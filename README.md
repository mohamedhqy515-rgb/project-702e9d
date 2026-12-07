# رفيق التفوق

أنشئ لي تطبيق ويب متجاوب باللغة العربية (اتجاه من اليمين إلى اليسار RTL) مخصص لمساعدة طلاب المرحلة الثانوية على المذاكرة وتنظيم الوقت. يجب أن يكون التصميم عصرياً وبسيطاً ومريحاً للعين مع دعم زر للتبديل بين الوضع الليلي (Dark Mode) والنهاري.

أضف شريطاً علوياً ثابتاً (Header) في جميع صفحات التطبيق يظهر فيه اسم التطبيق "رفيق التفوق"، وبجانبه بخط صغير وأنيق عبارة: "تطوير: محمد" مع أيقونة برمجة بسيطة.

اجعل التطبيق يحتوي على شريط تنقل سفلي فيه 3 أقسام كبداية:

1. الرئيسية: تعرض عداداً تنازلياً للأيام المتبقية على امتحانات الشهادة الثانوية (قابل للتعديل من قبل الطالب)، وعدد ساعات المذاكرة اليومية، وسلسلة الأيام المتتالية (Streak)، مع عبارة تحفيزية يومية تتغير تلقائياً.

2. المواد والمهام: تتيح للطالب إضافة مواده الدراسية (مثل الرياضيات، الفيزياء، الكيمياء، الأحياء، اللغة العربية، اللغة الإنجليزية)، وإضافة دروس أو مهام تحت كل مادة مع إمكانية وضع علامة "تم الإنجاز" وحساب نسبة التقدم في كل مادة بشريط مئوي.

3. مؤقت التركيز (بومودورو): مؤقت دائري أنيق يتيح اختيار المادة التي يذاكرها الطالب حالياً، مع خيارات وقت (25 دقيقة، 45 دقيقة، 60 دقيقة) ووقت راحة، وعند انتهاء الجلسة تُضاف الدقائق تلقائياً إلى سجل ساعات مذاكرة الطالب وتمنحه نقاطاً تحفيزية.

احفظ بيانات الطالب محلياً في المتصفح (LocalStorage) حتى لا تضيع عند إغلاق الصفحة.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://project-702e9d.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/09c95716-255d-4360-8825-31050df1aa54).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
