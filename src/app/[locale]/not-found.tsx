import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x pt-24 pb-12 text-center">
      <p className="latin-display text-[22vw] sm:text-[12rem] leading-none" aria-hidden>404</p>
      <h1 className="mt-6 text-xl font-semibold">الصفحة مش موجودة · Page not found</h1>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/ar" className="btn btn-solid">الرئيسية</Link>
        <Link href="/en" className="btn btn-ghost">Home</Link>
      </div>
    </div>
  );
}
