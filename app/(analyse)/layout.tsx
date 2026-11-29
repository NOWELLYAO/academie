import SectionTabs from "@/components/SectionTabs";
import AttenteNotes from "@/components/AttenteNotes";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionTabs />
      <AttenteNotes>{children}</AttenteNotes>
    </>
  );
}
