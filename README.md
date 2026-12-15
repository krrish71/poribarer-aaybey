# Poribarer Aaybey

**পরিবারের আয়-ব্যয়ের হিসাব রাখার ওয়েব অ্যাপ।**

## ডাউনলোড

- **[Download ZIP — সর্বশেষ সংস্করণ](https://github.com/krrish71/poribarer-aaybey/archive/refs/heads/main.zip)**
- [স্থিতিশীল ব্যাকআপ ZIP](https://github.com/krrish71/poribarer-aaybey/archive/refs/heads/backup/stable-before-hosting-change.zip)
- [GitHub Repository](https://github.com/krrish71/poribarer-aaybey)

### মোবাইলে ZIP ডাউনলোড করার নিয়ম
1. উপরের **Download ZIP** লিংকে চাপ দিন।
2. ZIP ফাইলটি ফোনের Downloads ফোল্ডারে সেভ হবে।
3. ZIP খুললে অ্যাপের সোর্স ফাইলগুলো পাবেন।

> **গুরুত্বপূর্ণ:** ZIP হলো অ্যাপের সোর্স কোড; এটি Android APK নয়। ZIP ডাউনলোড করলেই সরাসরি ইনস্টল হবে না। অ্যাপটি চালাতে ওয়েব হোস্টিং এবং সংযুক্ত Supabase backend প্রয়োজন।

## Backend ও ডেটা
এই প্রকল্পে Supabase ব্যবহার করা হয়েছে—লগইন, ডেটাবেস এবং একাধিক ডিভাইসে একই পরিবারের ডেটা সিঙ্ক করার জন্য। GitHub-এ সোর্স কোড প্রকাশ করা মানে Supabase বন্ধ করা নয়। Supabase প্রকল্পটি চালু থাকতে হবে।

## নিরাপত্তা
- কোনো ব্যক্তিগত আয়-ব্যয়ের ডেটা, পাসওয়ার্ড, service-role key বা API secret এই repository-তে রাখা উচিত নয়।
- Frontend-এ ব্যবহৃত Supabase publishable key গোপন key নয়; ডেটার নিরাপত্তা অবশ্যই Supabase Row Level Security (RLS) নীতির ওপর নির্ভর করবে।
- নিজের Supabase project-এ ব্যবহার করতে হলে নিজের backend configuration ও security policies সেট করতে হবে।

## বর্তমান অবস্থা
এই repository-তে ওয়েব অ্যাপের সোর্স ফাইল এবং Supabase function code রাখা আছে। এটি Android APK বা স্বয়ংক্রিয়ভাবে deploy করা hosted app নয়।
