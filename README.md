<div dir="rtl">

# DZRT - AJA

بانل لبريمير فيه أداتين: **فيديو خام** و**عاجل**.

## التثبيت على ماك

افتح Terminal والصق السطر ده ودوس Enter:

```bash
curl -fsSL https://raw.githubusercontent.com/TheMoursi/dzrt-panel/main/install.sh | bash
```

بينزّل حوالي 1 جيجا أول مرة. لما يخلص اقفل بريمير خالص وافتحه، وبعدين Window ← Extensions ← DZRT - AJA.

## التثبيت على ويندوز

افتح PowerShell والصق السطر ده ودوس Enter:

```powershell
irm https://raw.githubusercontent.com/TheMoursi/dzrt-panel/main/install.ps1 | iex
```

نسخة ويندوز لسه متجربتش على جهاز حقيقي.

## أول مرة تفتحه

من الترس فوق ← عام ← ملفاتك، اختار فولدر التصدير وقوالب الثامب وفولدر المزيكا وفولدر الإحالات. القوالب والخطوط مش جوا التحميل، خدها من شغلك. ومحتاج في بروجكت بريمير بن اسمه «سيكونس» فيه قوالب الخام والعاجل.

## التحديث

لما تنزل نسخة جديدة هيظهر «فيه تحديث» في الصفحة الرئيسية، ودوسة واحدة بتحدّث. الإعدادات بتفضل زي ما هي، والنسخة القديمة بتتحفظ وتقدر ترجعلها من الإعدادات.

## الشيل

```bash
rm -rf "$HOME/Library/Application Support/Adobe/CEP/extensions/DZRT" "$HOME/Library/Application Support/DZRT"
```

</div>
