import { gameById } from "@/lib/catalog";
import { ComingSoonPreview } from "./ComingSoonPreview";
import { DartDarePreview } from "./DartDarePreview";
import { FiveTanksPreview } from "./FiveTanksPreview";
import { FlipwirePreview } from "./FlipwirePreview";
import { GreatRemainderPreview } from "./GreatRemainderPreview";
import { HoldTheHillPreview } from "./HoldTheHillPreview";
import { DontCraterPreview } from "./DontCraterPreview";
import { LongMemoryPreview } from "./LongMemoryPreview";
import { MugwumpCoPreview } from "./MugwumpCoPreview";
import { MusicPreview } from "./MusicPreview";
import { OuttaPreview } from "./OuttaPreview";
import { OverShortPreview } from "./OverShortPreview";
import { PaneAndSimplePreview } from "./PaneAndSimplePreview";
import { SolYSombraPreview } from "./SolYSombraPreview";
import { SticklerPreview } from "./SticklerPreview";
import { TenTurnsPreview } from "./TenTurnsPreview";
import { TwoHumpsPreview } from "./TwoHumpsPreview";
import { WombatsPreview } from "./WombatsPreview";

/** Each program brings its own living preview; the halls just place it. */
export function ProgramPreview({ id }: { id: string }) {
  switch (id) {
    case "music":
      return <MusicPreview />;
    case "23mtch":
      return <SticklerPreview />;
    case "escape":
      return <OuttaPreview />;
    case "lander":
      return <DontCraterPreview />;
    case "two-humps":
      return <TwoHumpsPreview />;
    case "long-memory":
      return <LongMemoryPreview />;
    case "over-short":
      return <OverShortPreview />;
    case "ten-turns":
      return <TenTurnsPreview />;
    case "sol-y-sombra":
      return <SolYSombraPreview />;
    case "dart-dare":
      return <DartDarePreview />;
    case "flipwire":
      return <FlipwirePreview />;
    case "great-remainder":
      return <GreatRemainderPreview />;
    case "mugwump-co":
      return <MugwumpCoPreview />;
    case "hold-the-hill":
      return <HoldTheHillPreview />;
    case "wombats":
      return <WombatsPreview />;
    case "five-tanks":
      return <FiveTanksPreview />;
    case "pane-and-simple":
      return <PaneAndSimplePreview />;
    default: {
      const game = gameById(id);
      return game ? <ComingSoonPreview game={game} /> : null;
    }
  }
}
