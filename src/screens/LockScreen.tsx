import { DEMO } from '../moves';
import Mascot from '../components/Mascot';
import TalkNow from '../components/TalkNow';

/** Demo prelude: 1:14 am, a notification from kai. */
export default function LockScreen({ onOpen, onTalk }: { onOpen: () => void; onTalk: () => void }) {
  return (
    <section className="screen lock" data-testid="screen-lock" aria-label="lock screen">
      <div className="lock-clock">
        <p className="lock-day">sunday</p>
        <p className="lock-time">{DEMO.time}</p>
      </div>
      <div className="lock-notif-wrap">
        <p className="lock-drama">dramatised demo</p>
        <div className="notif" role="status">
          <div className="notif-head">
            <span className="notif-avatar" aria-hidden="true">
              {DEMO.friendName[0]}
            </span>
            <span className="notif-name">{DEMO.friendName}</span>
            <span className="notif-when">{DEMO.time} am</span>
          </div>
          <p className="notif-msg">{DEMO.friendText}</p>
        </div>
      </div>
      <div className="grow" />
      <div className="lock-foot">
        <button type="button" className="btn btn-hl" data-testid="open-hilite" onClick={onOpen}>
          help me reply
        </button>
        <TalkNow onClick={onTalk} dark />
      </div>
      <Mascot pose="peek" className="lock-peek" />
    </section>
  );
}
