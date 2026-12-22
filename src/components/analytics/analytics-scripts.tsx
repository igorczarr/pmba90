import Script from 'next/script';
import { Suspense } from 'react';
import { AnalyticsObserver } from './analytics-observer';

const GTM_ID_RE = /^GTM-[A-Z0-9-]+$/i;
const META_PIXEL_ID_RE = /^\d{6,20}$/;
const CLARITY_ID_RE = /^[a-z0-9]{6,20}$/i;

export function AnalyticsScripts() {
  const rawGtm = process.env.NEXT_PUBLIC_GTM_ID?.trim() ?? '';
  const rawPixel = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
  const rawClarity = process.env.NEXT_PUBLIC_CLARITY_ID?.trim() ?? '';

  const gtmId = GTM_ID_RE.test(rawGtm) && rawGtm !== 'GTM-XXXXXXX' ? rawGtm : null;
  const pixelId = META_PIXEL_ID_RE.test(rawPixel) ? rawPixel : null;
  const clarityId = CLARITY_ID_RE.test(rawClarity) ? rawClarity : null;

  return (
    <>
      {gtmId && (
        <>
          <Script id="pmba90-gtm" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
              title="gtm"
            />
          </noscript>
        </>
      )}

      {pixelId && (
        <Script id="pmba90-meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${pixelId}');`}
        </Script>
      )}

      {clarityId && (
        <Script id="pmba90-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${clarityId}");`}
        </Script>
      )}

      <Suspense fallback={null}>
        <AnalyticsObserver />
      </Suspense>
    </>
  );
}
