# Furniture Storefront

Next.js ও Tailwind CSS দিয়ে তৈরি ফার্নিচার স্টোর। এতে পণ্যের পেজ, কার্ট, চেকআউট, কাস্টমার অ্যাকাউন্ট ও অ্যাডমিন ড্যাশবোর্ড আছে। Storefront-এর অ্যানিমেশনে GSAP ও ScrollTrigger ব্যবহার করা হয়েছে।

## লোকাল সেটআপ

Node.js 24 দিয়ে এই ফোল্ডারে টার্মিনাল খুলে চালান।

```sh
npm ci
npm run dev
```

[Storefront](http://localhost:3000) খুললে অ্যাপটি ডেমো পণ্য দিয়ে লোকাল SQLite ডেটাবেস তৈরি করবে। প্রথমবার [Admin](http://localhost:3000/admin) খুলে অ্যাডমিন পাসওয়ার্ড সেট করুন।

প্রোডাকশন বিল্ড ও প্রিভিউ চালাতে নিচের কমান্ড ব্যবহার করুন।

```sh
npm run build
npm start
```

## Cloudflare Workers

ডেপ্লয়, অ্যাডমিন সেটআপ ও আগের দোকানের ডেটা মাইগ্রেশনের জন্য [Cloudflare নির্দেশিকা](cloudflare/DEPLOY.md) দেখুন। Cash on Delivery সমর্থিত। Online Payment Demo একটি সিমুলেশন।
