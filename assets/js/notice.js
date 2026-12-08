(function () {
  try {
    var ar = (document.documentElement.lang || '').indexOf('ar') === 0;
    console.log('%cAxentro', 'font:800 28px sans-serif;color:#3ee08f;text-shadow:0 0 12px rgba(62,224,143,.5)');
    console.log(
      '%c' +
        (ar
          ? 'جميع الحقوق محفوظة © أحمد حمودة | Axentro. محتوى هذا الموقع وتصميمه وأكواده ملكية خاصة، ويُمنع نسخها أو إعادة استخدامها بدون إذن كتابي.'
          : 'All rights reserved © Ahmed Hamouda | Axentro. This site\'s content, design and code are proprietary and may not be copied or reused without written permission.'),
      'font:600 13px sans-serif;color:#d4d4d8'
    );
  } catch (e) {}
})();
