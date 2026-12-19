# AutoRocket: Supabase + Ringg AI se real calls aur auto WhatsApp

Is setup ke baad app mein ye sab asli hoga:

- **Real login**: Supabase Auth se. Har company ka data alag rehta hai (RLS).
- **Real AI calls**: aapke Ringg AI agent se outbound calls.
- **Inbound calls**: Ringg number par aane wali calls bhi app mein dikhengi.
- **Call ka poora record**: status, transcript, recording, AI summary aur callback request apne aap app mein aate hain.
- **Auto WhatsApp**: approved template bhejo. Customer reply karega to Ringg ka WhatsApp agent khud jawab dega, aur poori chat app mein aa jaayegi.

```
Browser (React app) ──login/data──▶ Supabase (Postgres + RLS + Realtime)
        │                                   ▲
        └──"Call now"──▶ Edge Function ──X-API-KEY──▶ Ringg AI ──▶ customer ka phone / WhatsApp
                                                     │
                         ringg-webhook ◀─────events──┘  (status, transcript, recording, analysis, chat)
```

Ringg ki API key sirf Supabase ke server secrets mein rehti hai. Browser mein sirf Supabase ka public URL aur anon key jaati hai.

---

## 1. Zaroori accounts

| Kya | Kahan se | Kisliye |
|---|---|---|
| Supabase project | supabase.com → New project (region: Mumbai) | Database, login, server functions |
| Ringg AI workspace + **API key** | ringg.ai dashboard → Workspace / API key | Calls aur WhatsApp |
| Ringg mein ek **outbound agent** | Ringg dashboard → Agents | Jo call karega |
| Ringg mein ek **phone number** | Ringg → Phone numbers (buy ya apni telephony laayein) | Caller ID |
| (WhatsApp ke liye) Ringg mein **WhatsApp agent** + WhatsApp Business number connect + **approved template** | Ringg → WhatsApp agents / Connect WhatsApp | Auto reply |
| Supabase CLI | `npm i -g supabase` | Deploy karne ke liye |

## 2. Database banayein

```bash
cd autorocket-react
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push          # supabase/migrations/… wala schema + RLS bana dega
```

Is step mein ye tables bante hain: organizations, memberships, contacts, ringg_agents, ringg_numbers, calls, wa_chats, callbacks, webhook_events aur audit_log. Har table par RLS on hai, aur `calls` aur `wa_chats` mein sirf server likh sakta hai, isliye koi browser se nakli call record nahi bana sakta.

## 3. Server secrets daalein (browser mein kabhi nahi)

```bash
supabase secrets set \
  RINGG_API_KEY="ringg-workspace-api-key" \
  RINGG_WEBHOOK_SECRET="$(openssl rand -hex 32)" \
  RINGG_WORKSPACE_ID="ringg-workspace-uuid" \
  RINGG_WA_PHONE_NUMBER_ID="meta-whatsapp-phone-number-id" \
  APP_ORIGIN="https://aapka-app-domain.com"
```

- `RINGG_WORKSPACE_ID` aur `RINGG_WA_PHONE_NUMBER_ID` sirf WhatsApp ke liye chahiye.
- `APP_ORIGIN` ko local testing mein `http://localhost:5173` rakhein.

## 4. Functions deploy karein

```bash
supabase functions deploy ringg-call
supabase functions deploy ringg-whatsapp
supabase functions deploy ringg-sync
supabase functions deploy ringg-call-details
supabase functions deploy ringg-webhook --no-verify-jwt   # Ringg ke paas Supabase login nahi hota; secret header check hota hai
```

## 5. App chalayein

```bash
cp .env.example .env      # VITE_SUPABASE_URL aur VITE_SUPABASE_ANON_KEY bharein
npm install
npm run dev
```

Phir app mein ye karein:

1. **Create an account** par apna account aur organisation banayein. Aap owner banenge.
2. **Real calls & WhatsApp → Ringg setup** kholein. Teeno secrets "Set" dikhne chahiye.
3. **Sync from Ringg** dabayein. Aapke Ringg agents aur numbers aa jayenge.
4. Har agent par **Connect webhooks** dabayein. Dhyaan rahe: isse us agent ke purane Ringg webhooks replace ho jaate hain.
5. **Contacts** mein number save karein aur consent record karein.
6. **Place a call** se real call karein. Status, transcript aur recording **Calls** tab mein live aayenge.
7. WhatsApp ke liye: **WhatsApp** tab se template bhejein. Customer ke reply par agent khud jawab dega.

## 6. Safety rules jo code mein lage hain

- Jis contact par **DND** laga hai ya **consent** record nahi hai, use call ya message nahi jaata. Ye check server par hota hai.
- Calls sirf **9 baje subah se 9 baje raat** ke beech hoti hain (organisation ke time zone mein). Ringg call ko us window tak rok kar rakhta hai.
- Har request par user ka role check hota hai. Analyst aur read-only user call nahi kar sakte. Sync aur webhook sirf owner aur admin kar sakte hain.
- Webhooks `X-Webhook-Secret` header se verify hote hain. Har event pehle `webhook_events` mein save hota hai, aur duplicate event dobara process nahi hota.
- Recording link lagbhag 1 din mein expire ho jaata hai. **Refresh from Ringg** dabane se naya link mil jaata hai.
- WhatsApp par pehla message approved template hi hona chahiye (Meta ka 24-ghante wala rule). Usse duplicate template na jaaye, iske liye idempotency key lagti hai.

India mein calling ke liye TRAI/DND, consent aur DPDP Act ke rules apne legal advisor se confirm karein. Ye legal advice nahi hai.

## 7. Agar kuch na chale

| Dikkat | Wajah aur hal |
|---|---|
| "Ringg API key is missing or wrong" | `RINGG_API_KEY` dobara set karein, phir functions redeploy karein |
| "Ringg balance or credit limit is too low" | Ringg wallet recharge karein |
| Call ho gayi par status "registered" par atki hai | Agent par **Connect webhooks** nahi dabaya. Ya phir `ringg-webhook` `--no-verify-jwt` ke bina deploy hua hai |
| Webhook aaya par call app mein nahi dikhi | Agent kisi organisation se sync nahi hua. Supabase → `webhook_events` table mein `error` column dekhein |
| WhatsApp par 409 `active_session_exists` | Customer ki chat pehle se khuli hai. Template ki zaroorat nahi, agent wahin jawab de raha hai |
| WhatsApp par 502 `delivery_failed` | Template ka naam ya variables ki ginti galat hai |

## Demo mode

Agar `.env` mein Supabase keys nahi hain to app pehle jaisa sample data ke saath chalta hai. Demo mode mein "Real calls & WhatsApp" page sirf setup steps dikhata hai aur koi nakli call nahi banata.
