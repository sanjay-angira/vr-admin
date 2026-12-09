
import Image from "next/image";
type AdminAuthCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function AdminAuthCard({
  title,
  subtitle,
  children,
}: AdminAuthCardProps) {
  return (
    <div className="admin-login-page flex min-h-screen items-center justify-center px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <Image
            src="/logo/site-vertical-logo-old.svg"
            alt="Vrindavan Rasa"
            width={240}
            height={70}
            className="mx-auto h-30 w-auto object-contain"
            priority
          />
        </div>

        <div className="rounded-2xl border border-admin-border bg-white p-8 shadow-lg shadow-blue-900/5">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-blue-950 text-center">{title}</h1>
            {subtitle && (
              <p className="mt-2 text-sm text-slate-500 text-center">{subtitle}</p>
            )}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
