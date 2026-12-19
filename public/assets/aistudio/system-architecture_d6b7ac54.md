# معمارية النظام (System Architecture) — ضفاف الخليج

**المرحلة 5–6** · القسم 1 **مؤكد**. القسم 2 وما بعده **اقتراح تصميم مني للبناء الحقيقي** (مش وصف لنظام موجود، لأن الموقع مفيهوش Backend).

---

## 1) اللي موجود فعلاً (Demo واجهة أمامية فقط)

**[مؤكد نصاً من `/settings` ← النظام]:** كل البيانات مُولَّدة محلياً داخل المتصفح، لا خادم ولا قاعدة بيانات ولا مصادقة حقيقية، وأي تغيير يختفي عند إعادة التحميل. الإصدار 1.0.0 «نسخة عرض». تسجيل الدخول = اختيار مستخدم.

```mermaid
flowchart LR
  U[المتصفح] --> CF[Cloudflare Pages<br/>ملفات ثابتة]
  CF --> SPA[React SPA + Router<br/>صفحات lazy chunks]
  SPA --> SEED[seed-*.js<br/>مولّد بيانات وقت التشغيل]
  SEED --> MEM[(ذاكرة المتصفح)]
  SPA --> RBAC[اختيار الدور = إخفاء قوائم وأزرار]
```

| العنصر | الحالة | ملاحظة |
|---|---|---|
| الاستضافة | Cloudflare Pages (`pages.dev`) | [مؤكد] |
| الواجهة | React + Router، build حديث (Vite/Rolldown-family)، chunk لكل صفحة | [مؤكد من أسماء الملفات] |
| الستايل | Tailwind-style tokens (`bg-surface`, `border-line`) + خط IBM Plex Sans Arabic، `theme-color #0E4B41` | [مؤكد] ألوان تقريبية (ما قدرتش أحمّل CSS) |
| البيانات | مولّدة وقت التشغيل: أعداد ثابتة (6 مشروعات، 18 عمارة، 428 وحدة، 240 عميل، 23 موظف، 5 حسابات بنكية، 66 حساب) وقيم متغيرة كل جلسة | [مؤكد] |
| الصلاحيات | UI فقط: 7 أدوار | [مؤكد] |
| الـ API | لا يوجد | [مؤكد] |

**درس مهم:** الـ demo متسق داخلياً (مثلاً رصيد الذمم = مجموع الأقساط غير المسددة = رقم الداشبورد). ده معناه إن مصدر الحقيقة واحد (قيود اليومية + جدول الأقساط) والباقي بيتشتق منه. ده بالظبط اللي لازم تعمله في الحقيقي.

---

## 2) المعمارية المقترحة للنظام الحقيقي [اقتراح]

```mermaid
flowchart TB
  subgraph Client
    WEB[Web App<br/>React/Next + RTL]
  end
  subgraph Backend
    API[API Layer]
    AUTH[Auth + RBAC]
    DOM[Domain Services<br/>CRM / Sales / Collection / Ops]
    POST[Posting Engine<br/>قيود اليومية]
    JOB[Jobs<br/>إشعارات، توليد أقساط، تنبيهات]
  end
  subgraph Data
    DB[(PostgreSQL)]
    FILES[(Object Storage<br/>مستندات وإيصالات PDF)]
  end
  EXT[واتساب / SMS / بريد / كشوف بنكية]
  WEB --> API --> AUTH
  API --> DOM --> POST --> DB
  DOM --> DB
  JOB --> DB
  JOB --> EXT
  DOM --> FILES
```

### مبادئ التصميم (مستنتجة من سلوك الـ demo)
1. **دفتر الأستاذ هو الحقيقة.** التقارير المالية كلها Views/Queries فوق `journal_lines`، ممنوع تخزين أرصدة منفصلة قابلة للتعديل.
2. **القيد المرحّل Immutable.** التصحيح = قيد عكسي (Reversal).
3. **الحدث التجاري يولّد قيداً في نفس الـ Transaction** (تحصيل، فاتورة، مصروف، مسير). لو القيد فشل، الحدث كله يفشل.
4. **الأقساط = Subledger** ومجموعها لازم يطابق حساب العملاء 1110 (شاشة الـ tie-out في الـ demo).
5. **الأبعاد على سطور القيد:** `project_id` و`cost_center_id`، وده اللي بيفصل «حسابات الشركة» عن «حسابات المشروعات».
6. **إقفال الفترات يمنع الترحيل** على مستوى قاعدة البيانات (Trigger/Check) مش في الـ UI بس.
7. **RBAC على الـ Backend.** الـ demo بيخفي الأزرار فقط، وده غير كافٍ. استخدم RLS لو Supabase/Postgres.
8. **Audit log** لكل عملية كتابة (مستخدم، دور، وقت، IP، وصف).

### وحدات الـ Backend
| الوحدة | المسؤولية |
|---|---|
| Identity | مستخدمين، أدوار، صلاحيات، جلسات |
| CRM | عملاء، مراحل، تفاعلات، متابعات، مطابقة |
| Inventory | مشروعات، عمارات، وحدات، حالة الوحدة وسجلها |
| Sales | حجوزات، عقود، خطط سداد، عمولات |
| Collection | أقساط، إيصالات، أعمار ديون، تنبيهات |
| Banking | حسابات، حركات، مطابقة |
| Accounting | دليل حسابات، قيود، فترات، موازنات، مراكز تكلفة، قوائم مالية |
| Costing | حركات تكلفة، توزيع، مخصص استكمال، ربحية |
| Operations | موردون، فواتير، مصروفات، رواتب، سلف، أصول، ضرائب |
| Platform | إعدادات، قوائم قابلة للتعديل، سجل نشاط، إشعارات، تصدير |

## 3) تدفق الحدث → القيد (Posting Engine)

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant Dom as Domain Service
  participant PE as Posting Engine
  participant DB
  UI->>API: تسجيل تحصيل
  API->>Dom: تحقق صلاحية + بيانات
  Dom->>DB: BEGIN
  Dom->>DB: insert payment + update installment
  Dom->>PE: build_entry(payment)
  PE->>DB: check period open
  PE->>DB: insert journal_entry + lines (posted)
  Dom->>DB: insert bank_transaction
  Dom->>DB: insert audit_log
  Dom->>DB: COMMIT
  API-->>UI: إيصال REC-…
```

## 4) مخاطر معمارية
| الخطر | العلاج |
|---|---|
| فصل الصلاحيات في الواجهة فقط | RLS/Policies + اختبارات لكل دور |
| تكرار تخزين الأرصدة | Views / Materialized Views تتحدث بعد الترحيل |
| سباق (Race) في حجز نفس الوحدة | `unique` partial index على حجز نشط لكل وحدة + Transaction |
| إيصال يتسجل مرتين | Idempotency key |
| أداء التقارير على آلاف القيود | فهارس على (account_id, date)، وTrial balance مجمّع شهرياً |
