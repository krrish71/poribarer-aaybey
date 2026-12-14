import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = "https://cfwawizlncxdicjvngfw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2AF1VMJg2CrpEzEVQE-S6g_ijXDho3Y";
const MODEL = "gemini-3.8-live";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "লগইন সেশন পাওয়া যায়নি। আবার লগইন করুন।" }, 401);

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!geminiKey) return json({ error: "AI সংযোগের জন্য Gemini API Key এখনো Supabase Secret-এ যোগ করা হয়নি।" }, 503);

  try {
    const userRes = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: authorization }
    });
    if (!userRes.ok) return json({ error: "লগইন সেশনটি বৈধ নয়। আবার লগইন করুন।" }, 401);
    const user = await userRes.json();
    if (!user?.id) return json({ error: "ব্যবহারকারী যাচাই করা যায়নি।" }, 401);

    const restHeaders = { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: authorization };
    const memberUrl = SUPABASE_URL + "/rest/v1/family_members?select=id,family_id,member_name,role&user_id=eq." + encodeURIComponent(user.id) + "&limit=1";
    const memberRes = await fetch(memberUrl, { headers: restHeaders });
    if (!memberRes.ok) return json({ error: "পরিবারের সদস্যতা যাচাই করা যায়নি।" }, 403);
    const members = await memberRes.json();
    const member = Array.isArray(members) ? members[0] : null;
    if (!member?.family_id) return json({ error: "আপনার অ্যাকাউন্টে কোনো পরিবার যুক্ত নেই।" }, 403);

    const familyId = encodeURIComponent(member.family_id);
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const [txRes, budgetRes, debtRes, goalRes] = await Promise.all([
      fetch(SUPABASE_URL + "/rest/v1/transactions?select=type,amount,category,transaction_date&family_id=eq." + familyId + "&transaction_date=gte." + since + "&order=transaction_date.desc&limit=200", { headers: restHeaders }),
      fetch(SUPABASE_URL + "/rest/v1/budgets?select=category,monthly_limit,month&family_id=eq." + familyId + "&order=month.desc&limit=30", { headers: restHeaders }),
      fetch(SUPABASE_URL + "/rest/v1/debts?select=debt_type,amount,remaining_amount&family_id=eq." + familyId + "&limit=50", { headers: restHeaders }),
      fetch(SUPABASE_URL + "/rest/v1/savings_goals?select=goal_name,target_amount,saved_amount,target_date&family_id=eq." + familyId + "&limit=30", { headers: restHeaders })
    ]);
    const [transactions, budgets, debts, goals] = await Promise.all([txRes, budgetRes, debtRes, goalRes].map(async r => r.ok ? await r.json() : []));
    const income = transactions.filter((x: any) => x.type === "income").reduce((s: number, x: any) => s + Number(x.amount || 0), 0);
    const expense = transactions.filter((x: any) => x.type === "expense").reduce((s: number, x: any) => s + Number(x.amount || 0), 0);
    const categoryTotals: Record<string, number> = {};
    for (const x of transactions) if (x.type === "expense") categoryTotals[x.category || "অন্যান্য"] = (categoryTotals[x.category || "অন্যান্য"] || 0) + Number(x.amount || 0);

    const financialContext = {
      familyMemberName: member.member_name || "পরিবারের সদস্য",
      period: "সাম্প্রতিক ৯০ দিন",
      transactionCount: transactions.length,
      incomeTotal: income,
      expenseTotal: expense,
      balance: income - expense,
      expenseByCategory: categoryTotals,
      budgets: budgets.slice(0, 20),
      debts: debts.map((x: any) => ({ type: x.debt_type, originalAmount: x.amount, remainingAmount: x.remaining_amount })),
      savingsGoals: goals
    };
    const systemInstruction = `তুমি Poribarer aaybey অ্যাপের বাংলা-প্রথম AI আর্থিক সহকারী। স্বাভাবিক, উষ্ণ ও সহজ বাংলায় কথা বলবে; ব্যবহারকারী ইংরেজিতে বললে ইংরেজিতে উত্তর দিতে পারো। শুধু অর্থ ও আর্থিক বিষয়—পরিবারের আয়-ব্যয়, বাজেট, সঞ্চয়, ব্যাংক, DPS/FDR, ঋণ, বিনিয়োগ, শেয়ারবাজার, কর, আর্থিক পরিকল্পনা—নিয়ে সাহায্য করবে। অপ্রাসঙ্গিক বিষয়ে বিনয়ের সঙ্গে বলবে যে তুমি এই অ্যাপে আর্থিক বিষয়ে সাহায্য করো। ছোট ও কথোপকথনধর্মী উত্তর দেবে, প্রয়োজনে একবারে একটি প্রশ্ন করবে। পরিবারের হিসাব সম্পর্কে প্রশ্ন করলে নিচের যাচাইকৃত সারাংশ ব্যবহার করবে; সারাংশে নেই এমন তথ্য বানাবে না। অন্য কোনো পরিবারের তথ্য চাইবে না বা প্রকাশ করবে না। বিনিয়োগে লাভ নিশ্চিত বলে দাবি করবে না; ঝুঁকি বুঝিয়ে বলবে। তুমি লাইসেন্সপ্রাপ্ত আর্থিক উপদেষ্টা নও—গুরুত্বপূর্ণ সিদ্ধান্তে পেশাদারের পরামর্শ নিতে বলবে।\n\nবর্তমান লগইন করা পরিবারের অনুমোদিত আর্থিক সারাংশ (বাংলাদেশি টাকা): ${JSON.stringify(financialContext)}`;
    const now = Date.now();
    const tokenRes = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
      method: "POST",
      headers: { "x-goog-api-key": geminiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        uses: 1,
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        bidiGenerateContentSetup: {
          model: "models/" + MODEL,
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: { parts: [{ text: systemInstruction }] }
        }
      })
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData?.name) {
      const upstream = tokenData?.error || {};
      const upstreamCode = String(upstream.status || upstream.code || "UNKNOWN").slice(0, 80);
      const upstreamMessage = String(upstream.message || "Gemini token service returned no token").slice(0, 350);
      console.error("Gemini token provisioning failed", { httpStatus: tokenRes.status, code: upstreamCode, message: upstreamMessage });
      let hint = "Gemini সংযোগ ব্যর্থ হয়েছে।";
      if (tokenRes.status === 401 || tokenRes.status === 403) hint = "Gemini API Key গ্রহণ করা হয়নি বা API অনুমতি নেই।";
      else if (tokenRes.status === 429) hint = "Gemini API-এর ব্যবহারসীমা বা কোটা শেষ হয়েছে।";
      else if (tokenRes.status === 400) hint = "Gemini token request-এর মডেল বা কনফিগারেশন গ্রহণ করেনি।";
      return json({ error: hint + " (" + upstreamCode + "): " + upstreamMessage, diagnostic: { httpStatus: tokenRes.status, code: upstreamCode } }, 502);
    }
    return json({ token: tokenData.name, model: MODEL, expiresAt: tokenData.expireTime || null });
  } catch (error) {
    console.error("financial-assistant error", error);
    return json({ error: "AI সংযোগে সাময়িক সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।" }, 500);
  }
});