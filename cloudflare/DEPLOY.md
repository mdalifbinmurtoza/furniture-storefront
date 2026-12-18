# Cloudflare Workers Free-তে Furniture Storefront

এই সেটআপে Cloudflare-এ Next.js অ্যাপ চলে। প্রোডাক্ট, স্টক, অ্যাকাউন্ট, ঠিকানা, ছবি ও অর্ডার Cloudflare-এর SQLite-backed Durable Object-এ থাকে। সাইট চালাতে লোকাল PC অন রাখার দরকার হয় না। সাধারণ Windows প্রিভিউ আগের SQLite ডেটাবেস ব্যবহার করে।

## প্রথমবার ডেপ্লয়

1. Node.js 24 দিয়ে `E-commerce` ফোল্ডারে PowerShell খুলুন। Cloudflare অ্যাকাউন্টে **Workers Free** সিলেক্ট করুন।
2. দরকার হলে `wrangler.jsonc`-এর `name`-এ নিজের Worker নাম দিন। নামটিই `workers.dev` ঠিকানার প্রথম অংশ হবে।
3. নিচের কমান্ড চালান। `wrangler login`-এর সময় ব্রাউজারে নিজের Cloudflare অ্যাকাউন্ট অনুমোদন করুন।

   ```powershell
   npm ci
   npx wrangler login
   npm run cf:deploy
   ```

4. Wrangler দেখানো HTTPS লিংকটি রাখুন। বিদ্যমান ডেটা আনতে চাইলে সাইটের লিংক শেয়ার বা প্রথম অ্যাডমিন তৈরি করার আগে মাইগ্রেশন করুন। নতুন খালি দোকান চাইলে **নতুন অ্যাডমিন সেটআপ** অংশে যান।

Worker build-এ OpenNext ব্যবহৃত হয়। Windows-এ adapter-সংক্রান্ত সমস্যা হলে একই প্রজেক্ট WSL বা Cloudflare Workers Builds থেকে build করা যায়। Workers Builds-এ Git repo যুক্ত করে build command হিসেবে `npm run cf:build` এবং deploy command হিসেবে `npx wrangler deploy` দিন। [OpenNext setup guide](https://opennext.js.org/cloudflare/get-started)

## বর্তমান লোকাল ডেটা আনা

স্ক্রিপ্ট লোকাল `.store/furniture.sqlite` থেকে প্রোডাক্ট, ছবি, গ্রাহক, ডেলিভারি ঠিকানা, অ্যাডমিন ও গ্রাহকের পাসওয়ার্ড হ্যাশ, অর্ডার এবং স্ট্যাটাস একবারের জন্য স্থানান্তর করে। পাসওয়ার্ড আগেরটাই থাকবে। ক্লাউড ঠিকানায় গ্রাহক ও অ্যাডমিনকে আবার সাইন ইন করতে হবে। লোকাল ব্রাউজারের cart আলাদা থাকবে।

PowerShell-এ `https://your-worker.example.workers.dev`-এর জায়গায় Wrangler-এর আসল ঠিকানা দিন।

```powershell
$migrationToken = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$migrationToken | npx wrangler secret put FURNITURE_MIGRATION_TOKEN
$env:FURNITURE_MIGRATION_TOKEN = $migrationToken
try {
  npm run cf:migrate -- https://your-worker.example.workers.dev
} finally {
  Remove-Item Env:FURNITURE_MIGRATION_TOKEN -ErrorAction SilentlyContinue
  $migrationToken = $null
}
```

মাইগ্রেশনের পর লাইভ Admin-এ পণ্য, গ্রাহক ও অর্ডার মিলিয়ে দেখে মাইগ্রেশন secret মুছুন।

```powershell
npx wrangler secret delete FURNITURE_MIGRATION_TOKEN
```

এই একবারের ইম্পোর্টে ২০ MiB পর্যন্ত snapshot নেওয়া যায়। চালু ক্লাউড দোকানে অ্যাডমিন তৈরি, রেজিস্ট্রেশন, অর্ডার বা ক্যাটালগ পরিবর্তন হয়ে গেলে সাধারণ ইম্পোর্ট থেমে যায়। বিদ্যমান লাইভ গ্রাহক, অর্ডার ও স্টক বরাদ্দ বজায় রাখতে মাইগ্রেশন কমান্ডের শেষে `--keep-live-data` যোগ করা যায়। একই গ্রাহক আইডি বা ইমেইল, একই অর্ডার আইডি, অপর্যাপ্ত স্টক, লাইভ অ্যাডমিন বা ক্যাটালগ পরিবর্তন থাকলে ইম্পোর্ট থেমে যায়। `.store`, `.orders`, `.env` ও OAuth credentials ব্যক্তিগত রাখুন। এগুলো public assets বা Git repo-তে যোগ করবেন না।

## নতুন অ্যাডমিন সেটআপ

মাইগ্রেশনে অ্যাডমিন অ্যাকাউন্ট এলে পুরোনো পাসওয়ার্ডই ব্যবহার করুন। খালি Worker-এ প্রথম অ্যাডমিনের জন্য Cloudflare secret সেট করুন। পাসওয়ার্ড ১২–১২৮ অক্ষরের হতে হবে।

```powershell
npx wrangler secret put FURNITURE_ADMIN_PASSWORD
```

নিজের `workers.dev/admin` ঠিকানায় সেই পাসওয়ার্ড দিয়ে সাইন ইন করুন। প্রথম সাইন-ইনে পাসওয়ার্ডের হ্যাশ ডেটাবেসে সেভ হয়। এরপর bootstrap secret মুছতে পারেন।

```powershell
npx wrangler secret delete FURNITURE_ADMIN_PASSWORD
```

## লাইভ সাইট যাচাই

নতুন গ্রাহকের welcome email চালু করতে প্রেরকের Gmail অ্যাকাউন্টে 2-Step Verification চালু করে এই সাইটের জন্য একটি App Password তৈরি করুন। Worker-এর **Settings → Variables and Secrets**-এ `GMAIL_SMTP_USER`-এ প্রেরকের Gmail ঠিকানা দিন এবং `GMAIL_APP_PASSWORD`-কে **Secret** হিসেবে যোগ করুন। দুটো মান সেভ করার পর নতুন টেস্ট অ্যাকাউন্ট রেজিস্টার করে ইমেইলটি মিলিয়ে দেখুন। [Google App Password নির্দেশিকা](https://support.google.com/accounts/answer/185833)

অর্ডার সেভ হলে একই Gmail সেটআপ থেকে চেকআউটের ইমেইল ঠিকানায় ইনভয়েস যায়। ডিফল্ট আনুমানিক সময় dispatch-এর পর ৩–৫ কর্মদিবস। Worker-এর `ORDER_DELIVERY_ESTIMATE` variable দিয়ে দোকানের ডেলিভারি সময় সেট করা যায়। Online Payment Demo-র ইমেইলে ডেমো ও শিপমেন্ট হবে না উল্লেখ থাকে।

- Storefront-এর পণ্য ও ছবি খুলে দেখুন।
- একটি টেস্ট customer account খুলে checkout করুন। তারপর Admin থেকে সেই অর্ডারের status বদলে **My Account**-এ মিলিয়ে দেখুন।
- Cash on Delivery কাজ করে। Online Payment Demo আগের মতো সিমুলেশন। লাইভ অনলাইন পেমেন্টের জন্য gateway সংযোগ আলাদাভাবে লাগবে।
- লোকাল Workers preview চালাতে `npm run cf:build`-এর পর `npm run cf:preview` ব্যবহার করুন। এই ডেটা ক্লাউডে যায় না।

Workers Free ও Durable Objects Free-এর নিজস্ব দৈনিক ও runtime সীমা আছে। লাইভ ট্রাফিক দেওয়ার পর Cloudflare dashboard-এ Metrics দেখুন। [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Durable Objects Free limits](https://developers.cloudflare.com/durable-objects/platform/pricing/)
