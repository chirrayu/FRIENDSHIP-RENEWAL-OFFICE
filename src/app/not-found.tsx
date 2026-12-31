import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ErrorState } from "@/components/StateViews";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <Navbar />
      <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
        <ErrorState
          code="FRO-404 / JURISDICTION NOT FOUND"
          meme="confused_cat"
          title="THIS DOSSIER DOES NOT EXIST."
          description="Either the URL wandered off into the void or this department was redacted."
          homeHref="/"
          homeLabel="RETURN TO THE OFFICE"
        />
      </main>
      <Footer />
    </div>
  );
}
