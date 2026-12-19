# مخطط قاعدة البيانات (Database Schema) — ضفاف الخليج

**المرحلة 5** · **كل المخطط [استنتاج]** لأن الموقع بدون قاعدة بيانات. الحقول اللي شفتها على الشاشات معلّمة بـ ✔ في عمود «مصدر».
الأكواد الظاهرة في الـ demo (`C-1114`, `REC-2026-01381`, …) بتتخزن كـ `code` فريد وتتولد بـ Sequence، والمعرّف الحقيقي UUID.

---

## 1) ER Diagram (مبسّط)

```mermaid
erDiagram
  USERS ||--o{ EMPLOYEES : "هو"
  EMPLOYEES }o--|| BRANCHES : "يتبع"
  PROJECTS ||--o{ BUILDINGS : "يضم"
  BUILDINGS ||--o{ UNITS : "يضم"
  CUSTOMERS ||--o{ INTERACTIONS : "له"
  CUSTOMERS ||--o{ FOLLOWUPS : "له"
  CUSTOMERS ||--o{ RESERVATIONS : "يحجز"
  UNITS ||--o{ RESERVATIONS : "تُحجز"
  RESERVATIONS ||--o| CONTRACTS : "تتحول"
  CUSTOMERS ||--o{ CONTRACTS : "يتعاقد"
  UNITS ||--o| CONTRACTS : "تُباع"
  CONTRACTS ||--o{ INSTALLMENTS : "جدول"
  INSTALLMENTS ||--o{ PAYMENT_ALLOCATIONS : "يُسدَّد"
  PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : "يوزّع"
  PAYMENTS }o--|| BANK_ACCOUNTS : "يدخل"
  BANK_ACCOUNTS ||--o{ BANK_TRANSACTIONS : "حركات"
  BANK_TRANSACTIONS }o--o| PAYMENTS : "مطابقة"
  CONTRACTS ||--o{ COMMISSIONS : "تولّد"
  VENDORS ||--o{ VENDOR_INVOICES : "يفوتر"
  VENDOR_INVOICES }o--o| PROJECTS : "تكلفة"
  JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : "سطور"
  ACCOUNTS ||--o{ JOURNAL_LINES : "حساب"
  PROJECTS ||--o{ JOURNAL_LINES : "بُعد"
  COST_CENTERS ||--o{ JOURNAL_LINES : "بُعد"
  ACCOUNTING_PERIODS ||--o{ JOURNAL_ENTRIES : "تحتوي"
  PROJECTS ||--o{ BUDGETS : "موازنة"
  BUDGETS ||--o{ BUDGET_LINES : "بنود"
```

## 2) الجداول

### 2.1 الهوية والصلاحيات
| جدول | حقول رئيسية | مصدر |
|---|---|---|
| `users` | id, email, password_hash, status, last_login_at | ✔ آخر دخول؛ الباقي استنتاج |
| `roles` | id, key (owner, gm, sales_manager, sales_rep, collector, accountant, auditor), name_ar | ✔ |
| `permissions` | id, resource, action (view/add/edit/delete/approve/export) | ✔ 19 مورد × 6 إجراءات |
| `role_permissions` | role_id, permission_id | ✔ 70 صلاحية |
| `user_roles` | user_id, role_id | استنتاج (ممكن عمود واحد) |
| `branches` | id, name | ✔ 4 فروع |
| `employees` | id, user_id, name, title, role_id, branch_id, sales_target, status | ✔ |
| `audit_log` | id, user_id, role, at, ip, action_type, description, entity, entity_id | ✔ (login/add/status_change/export) |

### 2.2 المشروعات والمخزون
| جدول | حقول | مصدر |
|---|---|---|
| `projects` | id, code (prj-01), name, developer, city, area, land_area, status (planning/under_construction/handover/completed), launch_date, delivery_date, amenities[], description, cost_allocation_basis (area/unit_type/building/value) | ✔ |
| `buildings` | id, project_id, letter, floors, units_per_floor | ✔ |
| `units` | id, code, project_id, building_id, floor, type, finishing, view, garden_area, gross_area, net_area, price, rooms, baths, delivery_date, status (available/reserved/sold/blocked), updated_at | ✔ |
| `unit_status_history` | id, unit_id, from_status, to_status, reason, ref_type, ref_id, at | ✔ |
| `unit_types` | id, name | ✔ 7 أنواع (قابل للتعديل) |

> وديعة الصيانة = `price × 8%` **تُحسب** ولا تُخزن (النسبة في settings).

### 2.3 CRM
| جدول | حقول | مصدر |
|---|---|---|
| `customers` | id, code (كود العميل), name, phone, phone2, email, city, job, source_id, advisor_id, stage_id, interest (1–3), budget_min, budget_max, project_interest_id, tags[], created_at | ✔ |
| `customer_stages` | id, name, order, color | ✔ 9 مراحل |
| `lead_sources` | id, name | ✔ 8 مصادر |
| `interactions` | id, customer_id, type, details, result (positive/neutral/…), employee_id, at, ref_type, ref_id | ✔ |
| `followups` | id, customer_id, subject, type (call/whatsapp), due_at, priority (low/normal/high), assignee_id, status (pending/done), done_at | ✔ |
| `customer_documents` | id, customer_id, file_url, type | ✔ تاب «المستندات» (محتواه ما اتفتحش) |

### 2.4 المبيعات
| جدول | حقول | مصدر |
|---|---|---|
| `reservations` | id, code (R-1116), customer_id, unit_id, advisor_id, amount, payment_method, reserved_at, expires_at, status (active/expired/converted/cancelled) | ✔ |
| `contracts` | id, code (C-1114), customer_id, unit_id, reservation_id, advisor_id, signed_at, list_price, discount, contract_value, down_payment, installments_count, frequency, status (active/…) | ✔ الخصم والمقدم |
| `installments` | id, contract_id, seq (0 = مقدم), due_date, amount, paid_amount, status (paid/partial/overdue/upcoming) | ✔ |
| `commissions` | id, contract_id, beneficiary_id, rate, amount, status (due/approved/paid), approved_by, approved_at, paid_at | ✔ |

> `status` للقسط **يفضّل يُحسب** من `paid_amount` و`due_date` ومهلة السماح، مش يُخزّن.

### 2.5 التحصيل والبنوك
| جدول | حقول | مصدر |
|---|---|---|
| `payments` | id, code (REC-2026-01381), customer_id, contract_id (nullable للحجز), amount, method, bank_account_id, reference, collector_id, paid_at, status (posted/under_review/bounced), notes, journal_entry_id | ✔ |
| `payment_allocations` | payment_id, installment_id, amount | استنتاج (لأن القسط يتدفع جزئياً وبغير ترتيب) |
| `payment_methods` | id, name, enabled | ✔ 5 طرق |
| `bank_accounts` | id, name, bank, branch, type (collection/operating/payroll/escrow), number, opening_balance, gl_account_id | ✔ |
| `bank_transactions` | id, bank_account_id, date, description, ref, direction, amount, category (collection/transfer/vendors/other), match_status (matched/review/unmatched), matched_payment_id | ✔ |
| `reconciliation_suggestions` | bank_tx_id, payment_id, score | استنتاج (ممكن تتحسب وقت العرض) |

### 2.6 المحاسبة
| جدول | حقول | مصدر |
|---|---|---|
| `accounts` | id, code (110201), name, parent_id, level, type (asset/liability/equity/revenue/cogs/expense), is_postable, normal_side | ✔ 66 حساب |
| `accounting_periods` | id, year, month, status (open/closed), closed_by, closed_at | ✔ |
| `journal_entries` | id, code (JV-2026-03337), date, period_id, description, ref_type, ref_id, status (draft/needs_approval/posted), reversed_by, created_by, approved_by | ✔ |
| `journal_lines` | id, entry_id, account_id, debit, credit, project_id, cost_center_id, memo | ✔ الأبعاد |
| `cost_centers` | id, code (CC-101), name, type (admin/branch/project), manager_id | ✔ 15 |
| `budgets` | id, name, project_id (nullable للتشغيل), fiscal_year | ✔ 7 |
| `budget_lines` | id, budget_id, cost_item_id, amount | ✔ |
| `tax_codes` | id, code, name, rate, kind | ✔ 5 أكواد |

**قيود DB مقترحة:**
- `CHECK (debit = 0 OR credit = 0)` على السطر، وTrigger بيتأكد `sum(debit)=sum(credit)` لكل قيد قبل الترحيل.
- منع الترحيل على حساب `is_postable = false` أو في فترة `closed`.
- منع UPDATE/DELETE على قيد `posted`.

### 2.7 التكاليف والعمليات
| جدول | حقول | مصدر |
|---|---|---|
| `cost_items` | id, name (أرض، أعمال إنشائية، مقاولو الباطن، مواد ومهمات، تشطيبات، بنية تحتية، هندسية، استشارات، تراخيص، توصيلات مرافق) | ✔ |
| `project_costs` | id, code (PC-…), project_id, cost_item_id, amount, date, description, nature, vendor_invoice_id, journal_entry_id | ✔ |
| `unit_cost_allocations` | unit_id, allocated_cost, basis, computed_at | استنتاج (أو تُحسب) |
| `vendors` | id, code (V-0020), name, type (contractor/supplier/government/service/consultant), contact | ✔ |
| `vendor_invoices` | id, code, vendor_id, project_id, building_id, item, due_date, amount, retention, paid_amount, status, journal_entry_id | ✔ |
| `expenses` | id, code (EX-…), category, cost_center_id, amount, bank_account_id, date, journal_entry_id | ✔ |
| `payroll_runs` | id, code (PR-202611), month, gross, deductions, net, accrual_date (25), pay_date (27) | ✔ |
| `payroll_lines` | run_id, employee_id, gross, deductions, advance_deduction, net | استنتاج |
| `advances` | id, code (ADV-…), employee_id, type (advance/loan), amount, installments, remaining | ✔ |
| `fixed_assets` | id, code (FA-0004), category, purchase_date, cost, monthly_depreciation, accumulated, book_value | ✔ |
| `settings` | key, value (reservation_days=14، grace_days=3، fiscal_year_start، notification toggles، company info، colors) | ✔ |

## 3) Views مشتقة (لا تُخزَّن)
| View | مشتق من |
|---|---|
| ميزان المراجعة / قائمة الدخل / الميزانية / التدفق | `journal_lines` ⨝ `accounts` بفلتر تاريخ وبُعد |
| الذمم المدينة وأعمارها | `installments` غير المسددة (يُطابق حساب 1110) |
| الذمم الدائنة وأعمارها | `vendor_invoices` |
| ربحية المشروع / الوحدة | `contracts` + `unit_cost_allocations` + `commissions` |
| تكلفة اكتساب العميل | `journal_lines` على حساب 6201 + `customers` + `contracts` |
| قوة المطابقة | `customers` (ميزانية) × `units` (سعر) بالقواعد في `business-workflows.md` |
| الداشبورد | كل ما سبق |

## 4) فهارس مهمة
`journal_lines(account_id, entry_date)`, `installments(due_date) WHERE paid_amount < amount`, `customers(advisor_id, stage_id)`, `units(project_id, status)`, `bank_transactions(bank_account_id, date)`, unique جزئي: `reservations(unit_id) WHERE status='active'`.

## 5) أسئلة مفتوحة
- هل الإيصال الواحد بيسدد أكثر من قسط؟ (الـ demo يوحي بإيصال لقسط واحد، فاعمل `payment_allocations` لو محتاج المرونة).
- التعامل مع الشيك المرتد وإلغاء العقد غير ظاهر في الـ demo، تحتاج تقرر.
