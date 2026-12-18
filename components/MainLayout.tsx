"use client";

import { usePathname } from "next/navigation";
import { CustomToaster } from "./CustomToaster";
import Footer from "./Footer";
import Header from "./Header";
import Providers from "./Providers";
import ScrollToTop from "./ScrollToTop";
import { cn } from "@/lib/utils";
import { CursorLight } from "./CursorLight";
import ScrollProgressBar from "./about/ScrollProgressBar";
import SiteAnalytics from "./SiteAnalytics";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");
  return (
    <Providers>
      <div className="md:w-[768px] w-full px-2 mx-auto">
        {!isAdminRoute && <ScrollProgressBar />}
        {!isAdminRoute && <Header />}
        <div className="hidden md:block">
          <CursorLight size={500} intensity={0.8} />
        </div>
        <main
          className={cn(
            "pb-10 transition-all",
            isAdminRoute ? "pt-10" : "pt-14",
          )}
        >
          {children}
        </main>
        {!isAdminRoute && <Footer />}
      </div>
      <SiteAnalytics />
      <ScrollToTop />
      <CustomToaster />
    </Providers>
  );
};
export default MainLayout;
