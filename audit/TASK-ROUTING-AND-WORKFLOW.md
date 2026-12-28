# TASK-ROUTING-AND-WORKFLOW.md
# خريطة استقبال وتوزيع وتنفيذ المهام — مخرجات المهمة التأسيسية رقم 001
# المصدر: E:\MyCompany\AI-Company\employees/task-dispatcher/ (ملفات المصدر مقروءة فقط)
# المجلد: E:\MyCompany\AI-Company\audit\
# READ-ONLY DOCUMENT — لا تعديل لأي ملف نظام، هذا تقرير توثيقي فقط.

---

## 1. أين يكتب المالك المهمة؟

وفقاً لملف `employees/task-dispatcher/tasks.md` (SOP):

> "Upon receiving a task in `inbox/`, scan `E:\MyCompany\AI-Company\employees\**\profile.md`."

**الوضع الفعلي:** لا يوجد مجلد `inbox/` فعال في النظام. لم يتم العثور على أي واجهة استلام مهام من المالك في الملفات fuente. TASK-001 تم إعداده يدوياً وليس عبر نظام استقبال تلقائي.

**النتيجة:** **NOT IMPLEMENTED** — لا يوجد مكان محدد وموثق يمكن للمالك كتابة مهامه فيه ومن ثم استلامها من النظام تلقائياً.

---

## 2. كيف يستقبل النظام المهمة؟

وفقاً لـ SOP في `tasks.md`:

1. **Scan**: Task Dispatcher يمسح `employees/**/profile.md` لاختيار الموظف الأنسب.
2. **Decompose**: المهمة تُقسّم إلى خطوات منفصلة.
3. **Assign**: matching حسب "What CAN Do" و "Subagent" metadata.
4. **Gate Check**: فحص البوابات الإجبارية.
5. **Output**: تُكتب Routing Ticket في `outbox/`.

**الدليل:** `employees/task-dispatcher/tasks.md` و `profile.md` و `permissions.json`.

**الوضع الفعلي:** Task Dispatcher موجود وملف `tasks.md` موثق، ولكن لا يوجد نظام استقبال تلقائي (no inbox listener, no webhook, no API endpoint).

---

## 3. كيف يحدد النظام الإدارة المختصة؟

Task Dispatcher يستخدم ملفات `profile.md` لكل موظف للتحقق من:
- `department`: sezione التبعية
- `role`: المنصب الوظيفي
- `What CAN Do`: القدرات الفعلية
- `subagent`: الوكيل الفرعي المرتبط

**مثال من TASK-001:**
- Direct Response Copywriter (Ad Agency)
- Scientific Editor (Science)
- Compliance Officer (Compliance) — mandatory gate
- QA (Technology) — final polish

---

## 4. كيف يختار الموظف أو الوكيل المناسب؟

بناءً على Metadata في كل `profile.md`:
- `level`: L1–L6
- `phase`: 0-6m, 6-18m, 18m+, active-phase-1
- `subagent`: الوكيل الفرعي الأساسي والثانوي
- `can_produce_verifiable_outputs`: نعم/لا

**مثال:** TASK-001 تم Assignه إلى Direct Response Copywriter لأنه مختص في "Evidence-Led Copywriter" وله subagent `ecc:copywriting`.

---

## 5. كيف يوزع المهام الفرعية؟

تاريخ TASK-001 في `outbox/TASK-001-Routing.md` يوضح التوزيع:

1. Direct Response Copywriter: Drafting
2. Scientific Editor: Fact-check
3. Compliance Officer: Safety Gate (MANDATORY)
4. QA: Final Polish

كل خطوة لها Ready-to-Run Prompt مخصص.

---

## 6. كيف تتم متابعة التنفيذ؟

- Routing Tickets تُكتب في `outbox/`
- النتائج تُحفظ في `outbox/` و `memory/`
- لوحة التحكم `public/index.html` تعرض "Pending Approval" (3 مهام في الوقت الحالي)

**الوضع الفعلي:** لا توجد واجهة تتبع متقدمة (لا حالات مثل "In Progress", "Blocked", "Completed" خارج تذاكر outbox الثابتة).

---

## 7. كيف تتم تبادل الملفات والنتائج؟

جميع الملفات تبقى محلية في `E:\MyCompany\AI-Company\`:
- تذاكر التوجيه: `outbox/`
- الذكريات والإجراءات: `memory/`
- الأحداث: `audit/events.jsonl`

لا يوجد تبادل ملفات خارج النظام (لا cloud storage، لا email، لا external API).

---

## 8. كيف تتم مراجعة الجودة؟

وفقاً لـ TASK-001:
1. Scientific Editor يتحقق من الدقة العلمية والطبية.
2. Compliance Officer يتحقق من وجود doctor disclaimers و absence of steroid promotion.
3. QA يقوم بالproofreading والتنسيق النهائي لمنصة فيسبوك.

**البوابة الإجبارية:** Compliance Officer يجب أن يصدر "PASS" أو "VETO" قبل الانتقال إلى QA.

---

## 9. كيف تتم مراجعة الامتثال؟

- Compliance Officer (voltagent-qa-sec:compliance-auditor) يراجع جميع النسخ والإعلانات.
- Security Officer (voltagent-qa-sec:security-auditor) يراجع جميع طلبات الأدوات والأسرار.
- Owner يعطي الموافقة النهائية على الإنفاق والنشر الخارجي.

**الدليل:** `security-policy.md` القسم 3 (Access & Connector Approval Workflow).

---

## 10. كيف تصل النتيجة إلى المالك؟

جميع المخرجات تبقى في `outbox/` كملفات Markdown محلية. لا يوجد نظام إرسال تلقائي إلى المالك (لا email، لا notification، no dashboard notification real-time).

**النتيجة:** نتيجة TASK-001 محفوظة في `outbox/TASK-001-Final-Approved.md` ولكن لا توجد آلية لإرسالها تلقائياً إلى المالك.

---

## 11. كيف تتم الموافقة النهائية؟

- Compliance Officer: PASS / VETO
- Owner: Approval نهائي للنشر أو الإنفاق أو الأدوات الخارجية
- Security Officer: مراجعة مسبقة لأي طلب وصول أو أداة

---

## 12. كيف يتم حفظ المهمة ونتائجها؟

- `outbox/TASK-001-Routing.md` — تذكرة التوجيه
- `outbox/TASK-001-Final-Approved.md` — الناتج النهائي المعتمد
- `audit/events.jsonl` — سجل الأحداث (evt_008 لتسجيل Task Dispatcher)

---

## 13. ملخص الفجوات في نظام توزيع المهام

| العنصر | الحالة | الدليل |
|---|---|---|
| مجلد inbox للاستقبال | NOT IMPLEMENTED |tasks.md يذكر inbox/ ولكن لا يوجد مجلد فعال |
| واجهة كتابة مهام من المالك | NOT IMPLEMENTED | لا يوجد نموذج أو واجهة توثيق |
| نظام توزيع تلقائي | NOT IMPLEMENTED | كل التوزيع يدوي عبر Task Dispatcher |
| تتبع حالة المهام (In Progress/Completed) | PARTIAL | فقط تذاكر outbox ثابتة |
| إرسال نتائج تلقائي للمالك | NOT IMPLEMENTED | النتائج تبقى في outbox محلياً |
| أبوابة الموافقة المفعلة | CONFIGURED | Compliance + Security + Owner موثقة في السياسة |
| نظام أرشفة المهام | PARTIAL | outbox/ و memory/ موجودة ولكنها ليست نظام أرشفة كامل |

---

## 14. المكان الدقيق لكتابة المهمة (الحالي)

**لا يوجد مكان محدد وموثق.** وفقاً لـ SOP، المهمة supposed أن تكتب في `inbox/` ولكن هذا المجلد غير موجود في النظام الفعلي.

**التوصية (مقترحة، تحتاج موافقة CEO):** إنشاء مجلد `inbox/` وواجهة بسيطة لاستقبال مهام المالك، مع إشعار Task Dispatcher تلقائياً.

---

**توقف条件:** هذا تقرير توثيقي فقط. لا تعديل لأي ملف نظام.