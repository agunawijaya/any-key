import { AnyKeyToy } from "@/components/hall/AnyKeyToy";
import { BookView } from "@/components/hall/BookView";
import { DeviceView } from "@/components/hall/DeviceView";
import { Footer } from "@/components/hall/Footer";
import { OrbitView } from "@/components/hall/OrbitView";
import { TodayStrip } from "@/components/kit/TodayStrip";
import { TopBar } from "@/components/hall/TopBar";
import { WallView } from "@/components/hall/WallView";

/*
 * The Hall renders all three styles; CSS shows the one saved in the
 * visitor's preferences (set on <html> before first paint).
 */
export default function HallPage() {
  return (
    <>
      <TopBar />
      <main>
        <h1 className="sr-only">Any Key: the BASIC classics hall</h1>
        <TodayStrip className="hall-today" />
        <WallView />
        <OrbitView />
        <DeviceView />
        <BookView />
      </main>
      <Footer />
      <AnyKeyToy />
    </>
  );
}
