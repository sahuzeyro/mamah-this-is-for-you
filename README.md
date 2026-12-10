# 🎂 Birthday Surprise

একটি সুন্দর, মোবাইল-ফ্রেন্ডলি Birthday Surprise Website। নিজের নাম, জন্মদিন, Wish, ছবি, ভিডিও ও মিউজিক পরিবর্তন করতে শুধু `config.json` এডিট করুন।

## 🔗 দরকারি লিংক

- **GitHub Repository:** https://github.com/sahuzeyro/mamah-this-is-for-you
- **Render Dashboard:** https://dashboard.render.com/
- **Render – New Web Service:** https://dashboard.render.com/select-repo?type=web
- **Render Documentation:** https://render.com/docs
- **UptimeRobot Dashboard:** https://dashboard.uptimerobot.com/

## 🚀 Render-এ চালু করার নিয়ম

1. GitHub-এ লগইন করে উপরের Repository-টি খুলুন।
2. [Render Dashboard](https://dashboard.render.com/) এ গিয়ে **New → Web Service** নির্বাচন করুন।
3. GitHub Repository কানেক্ট করে `mamah-this-is-for-you` সিলেক্ট করুন।
4. নিচের সেটিংস দিন:

   | Setting | Value |
   |---|---|
   | Name | `birthday-surprise` |
   | Runtime | `Node` |
   | Branch | `main` |
   | Build Command | ফাঁকা রাখুন |
   | Start Command | `npm start` |
   | Instance Type | প্রয়োজন অনুযায়ী নির্বাচন করুন |

5. **Create Web Service** চাপুন। Deploy শেষ হলে Render একটি ওয়েব লিংক দেবে—সেটিই সবার সঙ্গে শেয়ার করতে পারবেন।

## 📡 Website Uptime Monitor

Website চালু হওয়ার পর Render থেকে পাওয়া সম্পূর্ণ URL কপি করুন। এরপর:

1. [UptimeRobot](https://uptimerobot.com/) এ অ্যাকাউন্ট খুলুন।
2. Dashboard থেকে **Add New Monitor** নির্বাচন করুন।
3. Monitor Type হিসেবে **HTTP(s)** দিন।
4. URL ঘরে আপনার Render Website URL পেস্ট করুন।
5. Monitor Name দিন `Birthday Surprise Website`, তারপর Save করুন।

এখন UptimeRobot নিয়মিত ওয়েবসাইটটি চেক করবে এবং সাইট ডাউন হলে নোটিফিকেশন দিতে পারবে।

> **মনে রাখবেন:** UptimeRobot হলো Website Monitoring Service—এটি ১০০% Uptime নিশ্চিত করে না। Render-এর Free Web Service-এ ১৫ মিনিট কোনো Inbound Traffic না থাকলে Service Sleep করতে পারে; পরের Visit-এ আবার চালু হতে প্রায় এক মিনিট লাগতে পারে। সবসময় চালু রাখতে Render-এর Paid Instance প্রয়োজন হতে পারে। [Render Free Service-এর সীমাবদ্ধতা](https://render.com/docs/free)

## ⚙️ নিজের মতো Customize করুন

সব ব্যক্তিগত Content `config.json` ফাইলে রাখা হয়েছে। সাধারণত HTML বা JavaScript পরিবর্তন করতে হবে না।

| Config Key | কী পরিবর্তন হবে |
|---|---|
| `birthday` | নাম ও জন্মদিনের তারিখ |
| `welcomeAria` | Welcome Gift-এর Accessibility Text |
| `calendarHeading`, `calendarSubheading`, `calendarCaption` | Calendar-এর লেখা |
| `wishHeadline`, `wishReturns`, `wishDedication` | Birthday Wish-এর শিরোনাম ও Caption |
| `wishMessage` | Wish Message-এর Paragraph |
| `wishFriendshipHeading`, `wishFriendshipText` | Friendship Section |
| `signature` | Wish-এর নিচের Signature |
| `videoUrl`, `videoHeading` | Video Link ও Heading |
| `album`, `albumHeading`, `albumFooter` | ছবির Link, Caption ও Album-এর লেখা |
| `cakeHeading`, `cakeAnimation` | Cake Section-এর লেখা ও Animation Settings |
| `musicUrl`, `musicVolume` | Background Music ও Volume |

**জন্মদিনের মাস:** `month` এর মান ০ থেকে শুরু হবে—জানুয়ারি `0`, ফেব্রুয়ারি `1`, … ডিসেম্বর `11`।

**Album Photo Format:**
```json
{
  "src": "https://example.com/photo.jpg",
  "alt": "Photo description",
  "caption": "Sweet Memory ♡"
}
```

পরিবর্তনগুলো Save করে GitHub-এ Push করুন। Render স্বয়ংক্রিয়ভাবে নতুন Version Deploy করবে (Auto-Deploy চালু থাকলে)। Config পরিবর্তনের পর Website Refresh করলেই নতুন Content দেখা যাবে।

## 💻 নিজের কম্পিউটারে চালানোর নিয়ম

প্রয়োজন: **Node.js 18 বা তার পরের Version**।

Repository Clone/Download করে Project Folder-এ Terminal খুলুন, তারপর:

```bash
npm start
```

Browser-এ খুলুন: http://localhost:3000

এই Project-এ আলাদা কোনো Package Install করার প্রয়োজন নেই।

## ✨ প্রধান ফিচার

- Surprise Gift Box দিয়ে Birthday Page Open
- Birthday Calendar ও Wish Message
- Background Music ও Music On/Off Control
- Video Section—Video চললে Background Music Pause হয়
- Photo Album ও Caption
- Animated Birthday Cake
- Mobile Responsive Design
- `config.json` থেকে Content Customize

---

**Made with ❤️ for a special birthday.**
