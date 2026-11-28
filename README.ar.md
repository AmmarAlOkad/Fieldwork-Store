# متجر Fieldwork

واجهة متجر إلكتروني متكاملة مبنية باستخدام **Spring Boot 4** و**Spring Security** و**JPA** و**MySQL** و**Thymeleaf** و**JavaScript** و**Stripe**.

يتضمن التطبيق واجهة تسوق ثنائية اللغة، وسلة مشتريات ثابتة، ومصادقة JWT، وإدارة صلاحيات المسؤول، وسجل طلبات، والدفع الآمن عبر Stripe Checkout.

## لقطات الشاشة

### واجهة المتجر

![الواجهة الرئيسية لمتجر Fieldwork](1LandPage.png)

### السلة والدفع

![السلة وتجربة الدفع الناجح](2CartPaid.png)

## المميزات

- كتالوج منتجات متجاوب مع البحث والتصنيف والترتيب
- واجهة تدعم العربية والإنجليزية واتجاه الكتابة من اليمين إلى اليسار
- سلة مشتريات مرتبطة بالمتصفح ومتزامنة مع واجهة البرمجة
- تسجيل الحساب وتسجيل الدخول والخروج وتغيير كلمة المرور
- مصادقة JWT باستخدام Access Token وRefresh Token
- حماية الصفحات والأوامر بواسطة Spring Security وأدوار `ADMIN` و`USER`
- إدارة المنتجات مسموحة للمسؤولين فقط
- إنشاء الطلبات وعرض سجل الطلبات
- الدفع عبر Stripe Checkout ومعالجة إشعارات Webhook
- إدارة قاعدة البيانات والترحيلات باستخدام Flyway
- توثيق API باستخدام OpenAPI وSwagger UI
- نقاط مراقبة باستخدام Spring Boot Actuator

## التقنيات المستخدمة

| الطبقة | التقنية |
|---|---|
| اللغة | Java 17 |
| الواجهة الخلفية | Spring Boot 4.2.0 وSpring MVC |
| الأمان | Spring Security وJWT باستخدام JJWT |
| البيانات | Spring Data JPA وHibernate وFlyway |
| قاعدة البيانات | MySQL |
| الواجهة الأمامية | HTML وCSS وJavaScript |
| القوالب | Thymeleaf |
| المدفوعات | Stripe Java SDK |
| توثيق API | Springdoc OpenAPI |
| أدوات البناء | Maven |

## التشغيل السريع

### المتطلبات

- Java 17 أو إصدار أحدث
- Maven 3.9 أو Maven Wrapper المرفق مع المشروع
- MySQL 8 أو إصدار أحدث
- حساب Stripe للاختبار والدفع

### 1. نسخ المشروع

```bash
git clone <your-repository-url>
cd "Spring Store"
```

### 2. إعداد MySQL والمتغيرات البيئية

أنشئ ملفًا باسم `.env` في جذر المشروع، ولا ترفعه إلى Git أو تشاركه.

```dotenv
JWT_SECRET=replace-with-a-long-random-secret
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET_KEY=whsec_replace_me
DATABASE_PASSWORD=replace-with-your-mysql-password
```

الإعداد الافتراضي للتطوير يستخدم:

- قاعدة البيانات: `store_api`
- المضيف: `localhost:3306`
- اسم المستخدم: `root`
- كلمة المرور الافتراضية: `MyPassword!`

غيّر القيم في `src/main/resources/application-dev.yaml` عند استخدام بيانات دخول مختلفة لـ MySQL.

### 3. تشغيل MySQL

يمكنك إنشاء قاعدة البيانات يدويًا:

```sql
CREATE DATABASE IF NOT EXISTS store_api;
```

تشغل Flyway ترحيلات قاعدة البيانات الموجودة في `src/main/resources/db/migration/` عند بدء التطبيق.

### 4. تشغيل التطبيق

**في Windows**

```powershell
.\mvnw.cmd spring-boot:run
```

**في macOS أو Linux**

```bash
./mvnw spring-boot:run
```

افتح المتجر من:

**http://localhost:8080**

## الإعدادات

الملف النشط افتراضيًا هو `dev`. توجد الإعدادات الرئيسية في:

- `src/main/resources/application.yaml`
- `src/main/resources/application-dev.yaml`
- `src/main/resources/application-prod.yaml`

| المتغير | الوظيفة |
|---|---|
| `JWT_SECRET` | توقيع والتحقق من رموز JWT |
| `STRIPE_SECRET_KEY` | المصادقة مع Stripe API |
| `STRIPE_WEBHOOK_SECRET_KEY` | التحقق من تواقيع إشعارات Stripe |
| `DATABASE_PASSWORD` | كلمة مرور MySQL في بيئة التطوير |
| `SPRING_DATASOURCE_URL` | رابط قاعدة بيانات الإنتاج |

مدة صلاحية Access Token هي 15 دقيقة، ومدة صلاحية Refresh Token هي 7 أيام.

لاستخدام بيئة الإنتاج، عيّن `SPRING_DATASOURCE_URL` واستبدل جميع المفاتيح والسرّيات بكلمات آمنة.

## روابط التطوير

| الخدمة | الرابط |
|---|---|
| واجهة المتجر | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| حالة التطبيق | http://localhost:8080/actuator/health |

## واجهة REST API

### المصادقة

| الطريقة | المسار | الصلاحية |
|---|---|---|
| `POST` | `/auth/login` | عام |
| `POST` | `/auth/refresh` | عام |
| `GET` | `/auth/me` | يحتاج تسجيل الدخول |

### المستخدمون

| الطريقة | المسار | الصلاحية |
|---|---|---|
| `GET` | `/users` | يحتاج تسجيل الدخول |
| `GET` | `/users/{id}` | يحتاج تسجيل الدخول |
| `POST` | `/users` | تسجيل عام |
| `PUT` | `/users/{id}` | يحتاج تسجيل الدخول |
| `DELETE` | `/users/{id}` | يحتاج تسجيل الدخول |
| `POST` | `/users/{id}/change-password` | يحتاج تسجيل الدخول |

### المنتجات

| الطريقة | المسار | الصلاحية |
|---|---|---|
| `GET` | `/products` | عام |
| `GET` | `/products/{id}` | عام |
| `POST` | `/products` | `ADMIN` |
| `PUT` | `/products/{id}` | `ADMIN` |
| `DELETE` | `/products/{id}` | `ADMIN` |

يدعم API تصفية المنتجات بواسطة `categoryId`، وتعمل معاملات التصفح والتقسيم حسب إعدادات التطبيق.

### السلة

| الطريقة | المسار | الصلاحية |
|---|---|---|
| `POST` | `/carts` | عام |
| `POST` | `/carts/{cartId}/items` | عام |
| `GET` | `/carts/{cartId}` | عام |
| `PUT` | `/carts/{cartId}/items/{productId}` | عام |
| `DELETE` | `/carts/{cartId}/items/{productId}` | عام |
| `DELETE` | `/carts/{cartId}/items` | عام |

### الطلبات والدفع

| الطريقة | المسار | الصلاحية |
|---|---|---|
| `GET` | `/orders` | يحتاج تسجيل الدخول |
| `GET` | `/orders/{orderId}` | يحتاج تسجيل الدخول |
| `POST` | `/checkout` | يحتاج تسجيل الدخول |
| `POST` | `/checkout/webhook` | Stripe |

## المصادقة

تخزن الواجهة Access Token في الذاكرة وتستخدم Refresh Token محفوظًا في Cookie لاستخدامه عند تجديد الجلسة.

أرسل Access Token إلى المسارات المحمية بهذا الشكل:

```http
Authorization: Bearer <access-token>
```

مسارا `/auth/login` و`/auth/refresh` متاحان بدون تسجيل دخول، بينما تحتاج أوامر الإدارة إلى دور `ADMIN`.

## الدفع عبر Stripe

لتشغيل Stripe Checkout تحتاج إلى:

1. مفاتيح Stripe للاختبار داخل ملف `.env`
2. إنشاء جلسة Checkout من خلال `/checkout`
3. جعل مسار `/checkout/webhook` متاحًا لـ Stripe

لاختبار Webhook محليًا، ثبّت Stripe CLI وسجّل الدخول إليه، ثم شغّل المستمع في نافذة طرفية منفصلة واتركه يعمل:

```bash
stripe listen --all-snapshot --forward-to http://localhost:8080/checkout/webhook
```

انسخ سر التوقيع الذي يعرضه Stripe CLI إلى `STRIPE_WEBHOOK_SECRET_KEY`.

استخدم بطاقات Stripe التجريبية فقط ولا تستخدم بطاقات حقيقية أو مفاتيح Stripe الحية أثناء التطوير.

## قاعدة البيانات والترحيلات

تدار بنية قاعدة البيانات بواسطة Flyway، والملفات موجودة في:

```text
src/main/resources/db/migration/
```

تشمل المراحل إنشاء وتعديل:

- المستخدمين والعناوين
- الملفات الشخصية والأدوار
- التصنيفات والمنتجات
- سلات التسوق وعناصر السلة
- الطلبات وعناصر الطلب
- بيانات تجريبية للمنتجات والتصنيفات

تشغل Flyway الترقيات تلقائيًا عند بدء التطبيق. عند تغيير البنية، لا تعدّل ملف ترحيل مطبقًا سابقًا؛ أنشئ ملفًا جديدًا مرقمًا.

## بنية المشروع

```text
src/main/java/com/codewithmosh/store/
├── admin/       مسارات المسؤول
├── auth/        المصادقة وJWT والأمان
├── carts/       بيانات السلة والخدمات وREST API
├── common/      الاستثناءات والبنية الأمنية المشتركة
├── orders/      الطلبات وسجل الطلبات
├── payments/    Stripe Checkout وWebhooks
├── products/    إدارة المنتجات والتصنيفات
├── users/       المستخدمون والعناوين والملفات والأدوار
└── StoreApplication.java

src/main/resources/
├── db/migration/  ترحيلات Flyway
├── static/        JavaScript وCSS والصفحة الرئيسية
├── templates/     قوالب Thymeleaf
└── application*.yaml
```

## الاختبارات

تشغيل مجموعة الاختبارات:

**في Windows**

```powershell
.\mvnw.cmd test
```

**في macOS أو Linux**

```bash
./mvnw test
```

يفضل استخدام قاعدة بيانات اختبار معزولة أو Testcontainers بدلًا من بيانات قاعدة بيانات الإنتاج.

## بناء التطبيق

إنشاء ملف JAR قابل للتشغيل:

```bash
./mvnw clean package
```

في Windows:

```powershell
.\mvnw.cmd clean package
```

سيظهر الملف في `target/store-1.0.0.jar`.

تشغيله باستخدام:

```bash
java -jar target/store-1.0.0.jar
```

## حل المشاكل الشائعة

### لا يمكن الاتصال بـ MySQL

- تأكد أن MySQL يعمل
- تأكد أن المنفذ `3306` متاح
- راجع اسم المستخدم وكلمة المرور في `application-dev.yaml`
- تأكد أن قاعدة `store_api` موجودة أو أن صلاحية إنشاء قاعدة البيانات متاحة

### لا يتم تحميل متغيرات `.env`

تأكد أن `.env` موجود في جذر المشروع وأن القيم متوافقة مع إعدادات التطبيق. أعد تشغيل التطبيق بعد تغيير المتغيرات.

### فشل الدفع عبر Stripe

- استخدم مفتاح Stripe للاختبار صالحًا
- تأكد أن سر التوقيع مضبوط
- أرسل Webhooks إلى رابط المحلي الصحيح
- راجع سجلات التطبيق لمعرفة أخطاء التوقيع أو معالجة الدفع

### الخطأ 401 Unauthorized

انتهت صلاحية Access Token أو لم يتم إرسالها. استخدم `/auth/refresh` أو سجّل الدخول مرة أخرى وأرسل التوكن الجديد في ترويسة `Authorization`.

### الخطأ 403 Forbidden

المستخدم مسجل للدخول لكنه يفتقد الدور أو الصلاحية المطلوبة، مثل دور `ADMIN`.

## ملاحظات الأمان

- لا ترفع `.env` أو أسرار JWT أو كلمات مرور MySQL أو مفاتيح Stripe
- غيّر أي سر تم مشاركته أو رفعه إلى مستودع سابقًا
- استخدم متغيرات البيئة في بيئة الإنتاج
- قيّد CORS بالأصول الموثوقة فقط
- استخدم HTTPS وCookies آمنة في بيئة الإنتاج
- احتفظ بمفاتيح Stripe الحية حصريًا في مدير أسرار آمن
