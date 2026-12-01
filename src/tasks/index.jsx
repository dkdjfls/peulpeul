import SequenceTask from './SequenceTask.jsx';
import PickTask from './PickTask.jsx';
import SortTask from './SortTask.jsx';
import StampTask from './StampTask.jsx';
import KioskTask from './KioskTask.jsx';
import EnvelopeTask from './EnvelopeTask.jsx';
import RitualTask from './RitualTask.jsx';

const MAP = { sequence: SequenceTask, pick: PickTask, sort: SortTask, stamp: StampTask, kiosk: KioskTask, envelope: EnvelopeTask, ritual: RitualTask };

export default function TaskRunner({ cfg, onDone, onQuit }) {
  const C = MAP[cfg.type];
  return <C cfg={cfg} onDone={onDone} onQuit={onQuit} />;
}
