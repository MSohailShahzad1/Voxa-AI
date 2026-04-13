import Header from "@/app/components/Header";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Header />
      <main className="pt-16 md:pt-20">{children}</main>
    </>
  );
}
