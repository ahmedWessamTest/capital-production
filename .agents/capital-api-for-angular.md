# Capital Insurance API

العقد ده مأخوذ من تطبيق Flutter الشغّال بتاريخ 9 ديسمبر 2026. العنوان الأساسي:

`https://capital.bondersmena.com/`

مفيش `/api/v1`. أي مسار قديم تحت `/api/v1` أو المسارات المقفولة في آخر الملف مش جزء من التطبيق الشغّال.

## قواعد عامة

كل الطلبات تروح لنفس الأصل `https://capital.bondersmena.com` وعلى HTTPS فقط.

الهيدرز الثابتة:

| Header | القيمة |
| --- | --- |
| `Accept` | `application/json` |
| `X-Requested-With` | `XMLHttpRequest` |

بعد تسجيل الدخول، كل طلب محمي ياخد:

`Authorization: Bearer {access_token}`

لو مفيش توكن، الهيدر ده ما يتبعتش. ما تبعتش `Bearer null` ولا `Bearer undefined`.

لو أي طلب محمي رجّع HTTP 401 والجسم:

```json
{"status": false, "message": "Unauthorized"}
```

امسح التوكن والبيانات المحفوظة وافتح شاشة تسجيل الدخول. الاستثناء: طلبات `api/auth/` وطلب `logout`. الـ 401 عليهم مش معناه إن الجلسة كلها خلّصت بنفس الطريقة.

`getHomeData` عام. وجوده شغال مش دليل إن المستخدم داخل.

فرع القرار على `status` وعلى وجود `access_token`، مش على كلمة `message` وحدها. كلمة النجاح في تسجيل الدخول متكتبة `sucess` من غير الحرف `c`.

### إزاي البيانات تتحفظ في الفرونت

| البيانات | المكان | ملاحظة |
| --- | --- | --- |
| `access_token` | تخزين آمن فقط (مش localStorage العادي) | هو السر الوحيد للجلسة. يتبعت في `Authorization` |
| بيانات المستخدم من غير التوكن | تخزين محلي بعد إزالة الأسرار | شيل `access_token` و`password` و`device_token` و`forget_code` و`remember_token` |
| `local_password_at` | مع بيانات المستخدم | مش سر. بيحدد هل تغيير كلمة المرور محتاج `current_password` |
| اللغة وعلامات الواجهة | تخزين عادي | مش بيانات حساب |

رقم المستخدم في مسارات الحساب هو `sub` جوه الـ JWT، وهو نفسه `user.id` في الرد الناجح. مسار تغيير كلمة المرور لازم يستخدم `sub`، ومش `user_id` في جسم الطلب.

`local_password_at`:

| القيمة | المعنى |
| --- | --- |
| المفتاح مش موجود في الـ JSON | اعتبر إن الحساب له كلمة مرور، وابعت `current_password` |
| `null` | حساب جوجل أو أبل لسه من غير كلمة مرور محلية. متبعتش `current_password` |
| تاريخ | كلمة المرور المحلية موجودة. ابعت `current_password` |

لو الاسم أو الإيميل أو الموبايل رجع فاضي أو `null`، المستخدم يكتبه بنفسه في التأمين وفي تواصل معنا. متستبدلش الموبايل الفاضي برقم جاهز. الحقل اللي فيه قيمة حقيقية يتقفل، والفاضي يفضل مطلوب.

### نوع الجسم

| النوع | امتى |
| --- | --- |
| JSON | تسجيل الدخول، التسجيل، إعادة التعيين، كلمة المرور، تحديث البروفايل، جوجل، أبل |
| Query string على POST | إنشاء lead، تواصل معنا، وشراء وثيقة من غير ملفات |
| `multipart/form-data` | وثيقة الوظيفة، مطالبة الوظيفة، وتعليقات الشات لما فيها ملف |

## 1. تسجيل الدخول

### POST `api/auth/signin`

JSON:

```json
{
  "email": "user@example.com",
  "password": "secret",
  "device_token": "optional-fcm-token"
}
```

`device_token` اختياري. لو فاضي متبعتش المفتاح.

نجاح HTTP 200، والقرار على وجود `access_token`:

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 3600,
  "message": "sucess",
  "user": {}
}
```

`expires_in` بالثواني. `user` من غير `password` و`remember_token` و`forget_code` و`device_token`. احفظ التوكن في التخزين الآمن، واحفظ نسخة المستخدم من غيره.

فشل لسه HTTP 200:

| الجسم | المعنى |
| --- | --- |
| `{"error":"Incorrect email. Please try again."}` | الإيميل غير معروف |
| `{"error":"Incorrect Password. Please try again."}` | كلمة المرور غلط |
| `{"error":"Your Account Has been Stopped"}` | الحساب موقف |
| `{"error":"Your Account Has been Deleted"}` | الحساب محذوف |

HTTP 429 بنفس نص الإيميل الغلط معناه إن محاولات الدخول خلّصت: 5 للحساب و30 للـ IP، لمدة 15 دقيقة. اعرض رسالة انتظار، ومتعاملوش كإيميل غلط. الدخول الناجح يصفّر عداد الحساب فقط.

### POST `api/auth/signup`

JSON: `name` و`phone` و`email` فقط. السيرفر هو اللي يولّد كلمة المرور ويبعتها بالإيميل. متبعتش `password` ولا `role`.

نجاح HTTP 200 من غير `access_token`:

```json
{"message": "User Successfully Registered", "user": {}}
```

متدخلش المستخدم للتطبيق. قوله يراجع الإيميل وبعدين يسجّل الدخول.

HTTP 400: `{"errors":{"email":[...]}}` أو `phone`.  
HTTP 429: `{"errors":{"email":["Too many requests"]}}`. الميزانية 5 للإيميل و5 للـ IP لمدة 15 دقيقة.

لو الضيف عمل lead وبعدين signup، الـ lead يتسجل، لكن الجلسة ما تتفتحش لحد ما يسجّل الدخول.

### POST `api/auth/signinGoogle`

JSON فقط:

```json
{
  "identity_token": "<google id token>",
  "nonce": "<raw nonce>",
  "device_token": "optional"
}
```

1. ولّد nonce خام من 16 إلى 128 حرف، من غير مسافات.
2. ابعت نفس النص لجوجل كـ OpenID nonce. متعملوش hash.
3. ابعت `identity_token` ونفس الـ nonce للـ API.
4. متبعتش `google_id` ولا `email` ولا `name` ولا `phone` كإثبات.

جمهور التوكن (`aud`) لازم يكون الـ web client، على أندرويد وiOS.

النجاح نفس JSON بتاع تسجيل الدخول. احفظ التوكن بنفس الطريقة.

HTTP 401:

```json
{"error": "Incorrect Email Or Password. Please try again."}
```

ده بيغطي توكن ناقص أو nonce غلط أو جمهور غلط أو إعادة استخدام أو إيميل له حساب بكلمة مرور. مفيش ربط حساب. لو الإيميل موجود بكلمة مرور، المستخدم يدخل بالإيميل.

HTTP 429 نفس النص. فرّق بالحالة: 401 رفض، 429 انتظار 15 دقيقة.

حساب متوقف أو محذوف واتحقق التوكن بتاعه: HTTP 200 ومعاه `en_error` مش `error`:

- `Your Account Has been Stopped`
- `Your Account Has been Deleted`

### POST `api/auth/signinApple`

نفس فكرة جوجل، مع فرق الـ nonce:

1. nonce خام 16 إلى 128 حرف.
2. أبل تاخد SHA-256 hex بحروف صغيرة.
3. الـ API ياخد `identity_token` والـ nonce الخام، مش الـ hash.

متبعتش `apple_id` ولا الاسم ولا الإيميل كإثبات. النجاح والرفض زي جوجل.

### POST `api/auth/resetUserCode`

JSON: `{"email":"user@example.com"}`.

الإيميل المعروف وغير المعروف الاتنين HTTP 200 وفيه مفتاح `success`. أول حرف في النص ممكن يكون `U+064F`. متستنتجش إن الإيميل موجود. الكود في الإيميل 64 حرف hex ومدته 10 دقايق.

HTTP 429: `{"error":"Incorrect OTP. Please try again."}`.

### POST `api/auth/resetUserPassword`

JSON:

```json
{
  "email": "user@example.com",
  "reset_code": "<64 hex>",
  "password": "new-secret"
}
```

نجاح HTTP 200: `{"success":"Password Changed Successfully"}`. مفيش توكن. كل التوكنات القديمة بتموت. امسح الجلسة وخلّي المستخدم يسجّل الدخول.

كود غلط أو منتهي: HTTP 200 `{"error":"Incorrect OTP. Please try again."}`.  
نفس النص مع HTTP 429 يعني الميزانية خلّصت. فرّق بالحالة.

شاشة الكود بتتحقق محليًا إن الكود 64 حرف hex، والطلب للسيرفر يحصل لما المستخدم يضبط كلمة المرور الجديدة.

## 2. الجلسة والبروفايل

### POST `logout`

المسار هو `/logout` على أصل الموقع، مش `/api/logout`.

المطلوب:

1. `GET /` عشان تجيب كوكي `XSRF-TOKEN`.
2. `POST /logout` مع `Authorization: Bearer {token}` و`Accept: application/json` و`X-XSRF-TOKEN` و`Cookie`.

التوكن لوحده متوقع يرجّع 419 ومش بيلغي الجلسة على السيرفر. لحد ما الرد يبقى 204، امسح الجلسة محليًا وقول للمستخدم إن الخروج من الجهاز تم والسرفر ما أكدّوش.

متخترعش مسار logout تاني.

### POST `api/app-profile/updateprofile/{id}`

`{id}` هو رقم المستخدم. JSON، والحقول المسموح تبعتها: `name` و`phone` و`email` و`gender` و`birth_date`. ابعت الحقل اللي فيه قيمة فقط.

ده بديل مسار `api/auth/update-data` المقفل. بيتنادى لما حساب جوجل أو أبل يكمل بيانات ناقصة، وبعدين الـ lead يتسجل.

نجاح 200 أو 201. حدّث الاسم والإيميل والموبايل المحفوظين من الجسم اللي اتبعت.  
400 على إيميل أو موبايل مستخدم. 429 انتظار.

### POST `api/app-profile/updatepassword/{id}`

`{id}` لازم يكون `sub` بتاع الـ JWT. `user_id` في الجسم يرجّع 404:

```json
{"success": false, "message": "Not found"}
```

توكن ناقص أو باطل: 401 `{"status":false,"message":"Unauthorized"}`.

دايمًا ابعت:

```json
{
  "password": "next-secret",
  "password_confirmation": "next-secret"
}
```

ابعت `current_password` فقط لما `local_password_at` مش `null`. اسم الحقل `current_password` مش `old_password`.

أول كلمة مرور لجوجل أو أبل، لما `local_password_at` تكون `null`:

```json
{
  "password": "first-secret",
  "password_confirmation": "first-secret"
}
```

نجاح 200:

```json
{
  "row": {},
  "success": "User Password Updated Successfully"
}
```

`row` من غير `password`. بعد النجاح `local_password_at` تتسجل، والتوكن المستخدم في الطلب يموت. مفيش `access_token` جديد. امسح الجلسة وافتح تسجيل الدخول.

| الحالة | الجسم | المعنى |
| --- | --- | --- |
| 400 | `errors.current_password` = `The password is incorrect.` | كلمة المرور الحالية ناقصة أو غلط |
| 400 | `errors.password` فيه confirmation | التأكيد مختلف أو ناقص |
| 400 | `errors.password` فيه required | كلمة المرور فاضية أو أطول من 4096 |
| 429 | نفس نص `current_password` | 5 محاولات للحساب و30 للـ IP، 15 دقيقة |

### POST `api/app-profile/deleteuser/{id}`

POST من غير جسم JSON إضافي. نجاح 200. بعدين امسح الجلسة.

### POST `api/app-profile/deactiveuser/{id}`

نفس شكل الحذف. نجاح 200.

### GET `api/app-profile/userpolicy/{id}?type=all`

وثائق المستخدم. محتاج توكن. `{id}` رقم المستخدم.

### GET `api/app-profile/userclaims/{id}?type=all`

مطالبات المستخدم. محتاج توكن.

## 3. الصفحات العامة

### GET `api/app-home/getHomeData`

Query اختياري: `user_id`. الصفحة عامة حتى من غير توكن. متستخدمهاش كاختبار تسجيل دخول.

### GET `api/app-home/getContactData`

بيانات صفحة التواصل: العناوين والتليفونات.

### GET `api/about-download`

من `data.elwinsh_link` بيتحفظ رابط الونش في الذاكرة طول الجلسة.

### POST `api/app-home/submitContact`

القيم في الـ query مش JSON:

`name` و`email` و`phone` و`message`.

لو أي قيمة من الاسم أو الإيميل أو الموبايل فاضية، الفورم يطلبها من المستخدم. متبعتش موبايل افتراضي.

نجاح 200.

### GET `api/app-home/getAboutData`

### GET `api/app-blogs/getEnglishBlogs`

### GET `api/app-blogs/getArabicBlogs`

حسب لغة الواجهة. تفاصيل المقالة بتتعرض من البيانات الراجعة في القائمة، والتطبيق الحالي مش بينادي مسار التفاصيل المنفصل.

### GET `api/app-category/getCategories`

### GET `api/app-policies/policies-content/{categoryId}?type={type}`

أرقام الأقسام في التطبيق:

| النوع | الرقم |
| --- | --- |
| medical | 1 |
| motor | 2 |
| building | 3 |
| job | 5 |

### GET `api/app-category/getsingleCategory/{categoryId}`

بيتطلب مع محتوى الوثيقة.

### GET `api/app-policies/policies-choices/{id}`

اختيارات الوثيقة قبل الشراء.

### GET `api/claim-info/1`

نص صفحة المطالبة.

### GET `api/getNotificationLog?user_id={id}`

سجل الإشعارات للمستخدم الداخل.

## 4. الـ leads والشراء

إنشاء الـ lead قيمه في الـ query على POST، مش JSON body.

| النوع | المسار | `category_id` |
| --- | --- | --- |
| motor | `api/app-leads/motor-lead` | 2 في شاشة العربية، وفي شاشة الأنواع العامة ممكن يتبعت 5 لو النوع مش medical ولا building |
| medical | `api/app-leads/medical-lead` | 1 |
| building | `api/app-leads/building-lead` | 3 |
| job | `api/app-leads/jop-lead` | 5 |

الحقول المشتركة: `name` و`email` و`phone` و`category_id`. الطبي والممتلكات والوظيفة في أول خطوة كمان `lead_type` بقيمة `individual` أو `corporate`.

نجاح 200 والـ id في `data.id`. احفظه كـ `leadId` لخطوات الشراء.

لو المستخدم مش داخل، بعد نجاح الـ lead نادِ `api/auth/signup` بنفس الاسم والموبايل والإيميل، ومتفتحش الجلسة.

لو المستخدم داخل وواحد من الاسم أو الإيميل أو الموبايل ناقص، حدّث البروفايل الأول بـ `updateprofile/{id}` وبعدين أنشئ الـ lead.

مسارات التحديث دي متتقفلش من التطبيق الشغّال، والويزارد بيكمل محليًا والكتابة الحقيقية تحصل في حفظ الوثيقة:

- `api/app-leads/motor-update`
- `api/app-leads/medical-update`
- `api/app-leads/building-update`
- `api/app-leads/jop-update`

طلب المكالمة كمان مش متوصل بمسار lead update. التطبيق بيعرض إن الطلب غير متاح.

### حفظ الوثيقة

نجاح 200 أو 201. القيم في الـ query، ما عدا الوظيفة multipart.

`POST api/app-policies/policies-medical-store`

فردي: `name` `email` `phone` `gender` `birth_date` `payment_method=cash` `active_status=requested` `medical_insurance_id` `user_id` `category_id=1`.

شركات: `name` `email` `phone` `request_type=corporate` `company_employee_number` `company_name` `company_address` `company_employee_avg` `payment_method=cash` `active_status=requested` `medical_insurance_id` `user_id` `category_id=1`. من غير `gender` و`birth_date`.

`POST api/app-policies/policies-motor-store`

`name` `email` `phone` `car_type` `car_brand` `car_model` `car_year` `car_price` `payment_method=cash` `active_status=requested` `motor_insurance_id` `user_id` `category_id=2`.

لو الاختيار Others، القيمة تبقى `Others - {النص}`.

`POST api/app-policies/policies-building-store`

فردي: `name` `email` `phone` `building_type` `building_country` `building_city` `building_price` `active_status=requested` `building_insurance_id` `payment_method=cash` `user_id` `category_id=3`.

شركات: نفس الاسم والإيميل والموبايل، ومعاهم `request_type=corporate` `company_type` `company_name` `company_address` `company_building_number` `company_building_total_money` `building_insurance_id` `payment_method=cash` `active_status=requested` `user_id` `category_id=3`. من غير حقول مكان العقار.

`POST api/app-policies/policies-jop-store`

فردي، multipart:

`name` `email` `phone` `jop_title` `jop_price` `jop_main_id` ملف `jop_second_id` ملف اختياري `active_status=requested` `jop_insurance_id` `payment_method=cash` `user_id` `category_id=5`.

شركات، query من غير ملفات: `name` `email` `phone` `request_type=corporate` `company_employee_number` `company_employee_avg` `company_name` `company_address` `jop_title` `jop_insurance_id` `company_employee_total_money` `payment_method=cash` `active_status=requested` `user_id` `category_id=5`.

حرف المسار `jop` مش `job`.

### GET `api/app-policies/policy-single/{insuranceId}?type={type}`

شات الوثيقة. `type` هو medical أو motor أو building أو jop.

### تعليق على الوثيقة

POST multipart، والمسار فيه `/{id}`:

- `api/app-policies/medical-comment/{id}`
- `api/app-policies/motor-comment/{id}`
- `api/app-policies/building-comment/{id}`
- `api/app-policies/jop-comment/{id}`

الحقول: `user_id` `user_role=user` `user_name` `comment` `comment_file` اختياري.

نجاح 200 أو 201. HTTP 400 و`errors.comment_file` يعني الملف مرفوض.

## 5. المطالبات

POST. الطبي والعربيات والممتلكات جسمهم Map عادي عند Dio فيتحول `multipart/form-data`. الوظيفة multipart وفيها ملفات.

| النوع | المسار | `category_id` |
| --- | --- | --- |
| medical | `api/app-claims/claim-medical-store` | 1 |
| motor | `api/app-claims/claim-motor-store` | 2 |
| building | `api/app-claims/claim-building-store` | 3 |
| job | `api/app-claims/claim-jop-store` | 5 |

الحقول المشتركة: `user_id` `name` `email` `phone` `status=requested` `description` `category_id`.

لو المطالبة على وثيقة موجودة: ابعت `*_insurance_id` و`*_insurance_number`.  
لو برقم وثيقة مكتوب: ابعت `*_insurance_number` وبيانات النوع.

العربية المكتوبة يدويًا كمان: `car_type` `car_brand` `car_model` `car_year` `car_price`.  
الممتلكات: `building_type` `building_country` `building_city` `building_price`.  
الوظيفة: ملفات الهوية في multipart.

نجاح 200.

### GET `api/app-claims/claim-single/{claimId}`

### تعليق على المطالبة

POST multipart من غير `/{id}` في آخر المسار:

- `api/app-claims/medical-comment`
- `api/app-claims/motor-comment`
- `api/app-claims/building-comment`
- `api/app-claims/jop-comment`

نفس حقول تعليق الوثيقة. 400 على `comment_file` يعني الملف مرفوض.

## 6. الملفات

لو قيمة الملف تطابق `^[a-f0-9]{32}$` فهي ملف خاص:

`GET api/files/{id}`

مع التوكن، والرد bytes مش رابط صورة. 404 يعني الملف مش متاح. 401 يمسح الجلسة لو الرسالة `Unauthorized`.

متطلبش المسارات العامة دي، التطبيق بيعتبرها مقفولة:

`jop_requests` `jop_claims` `jop_claim_comments` `jop_request_comments` `medical_claim_comments` `medical_request_comments` `motor_claim_comments` `motor_request_comments` `building_claim_comments` `building_request_comments`.

صور المحتوى والـ CMS تفضل مسارات عامة تحت العنوان الأساسي: `{baseUrl}{path}`.

## 7. مسارات مقفولة

التطبيق الشغّال مش بينادي المسارات دي. الفرونت ما يعتمدش عليها:

| المسار | البديل |
| --- | --- |
| `api/auth/create-password` | `api/app-profile/updatepassword/{sub}` |
| `api/auth/update-data` | `api/app-profile/updateprofile/{id}` |
| `api/app-leads/*-update` | خطوات محلية، والحفظ في `policies-*-store` |
| `api/company-medical/store` و`delete` و`empolyee-policy` | غير متاح في التطبيق |
| `api/company-jop/store` و`delete` و`empolyee-policy` | غير متاح في التطبيق |
| أي مسار `/api/v1` | المسارات المكتوبة فوق |
| `POST` إرسال إشعار | مش جزء من التطبيق |
| `/api/health` | مش جزء من التطبيق |

## 8. أخطاء بتكسر الفرونت لو اتعملت بالشكل القديم

- الدخول بيتفتح بوجود `access_token`، مش لأن الحالة 200.
- 429 في الدخول نصه شبه الإيميل الغلط. القرار على الحالة.
- التسجيل ما بيرجعش توكن وما بيدخلش التطبيق.
- جوجل وأبل: `identity_token` و`nonce` فقط. جوجل من غير hash، وأبل الـ hash يتبعت لأبل والخام للـ API.
- 401 و429 في الدخول الاجتماعي لهم نفس النص.
- تغيير كلمة المرور يستخدم `sub`، و`current_password` فقط لو `local_password_at` ليها تاريخ، وبعد النجاح التوكن يتمسح.
- الخروج على `/logout` ومعاه CSRF، مش `/api/logout`.
- الـ lead والـ contact والوثائق من غير ملفات بتتبعت query على POST.
- تحديث الـ lead وموظفين الشركات وcreate-password وupdate-data متتناداش.
- الموبايل الفاضي ما يتستبدلش برقم ثابت.
