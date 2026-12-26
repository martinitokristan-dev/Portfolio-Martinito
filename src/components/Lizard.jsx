import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import LizardChat from './LizardChat';
import { TEASERS } from '../lib/lizardTalk';
import './Lizard.css';

const TEASER_AT = [0, 5200, 24000]; // ms after its head appears
const TEASER_STAY = [3300, 6500, 6500];

const Lizard = () => {
  const calm = useReducedMotion();
  const canvasRef = useRef(null);
  const handleRef = useRef(null);
  const bubbleRef = useRef(null);
  const life = useRef(null);
  const said = useRef(0);
  const [here, setHere] = useState(false);
  const [chat, setChat] = useState(false);
  const [teaser, setTeaser] = useState(null);
  const [met, setMet] = useState(false); // once they have talked, no more unprompted lines

  useEffect(() => {
    let gone = false;
    // The 3D code is heavy, so it loads after the page is already usable.
    // It waits for the opening title to finish, then for a quiet moment.
    const quiet = new Promise((done) => {
      setTimeout(() => {
        if (window.requestIdleCallback) window.requestIdleCallback(done, { timeout: 1500 });
        else done();
      }, 1900);
    });
    quiet.then(() => import('../lib/lizardLife')).then(({ bringToLife }) => {
      if (gone) return;
      life.current = bringToLife({
        canvas: canvasRef.current, handle: handleRef.current, bubble: bubbleRef, calm, onSpot: setHere,
      });
    }).catch(() => { /* no WebGL: the page works without a lizard */ });
    return () => {
      gone = true;
      life.current?.stop();
      life.current = null;
    };
  }, [calm]);

  // A few unprompted lines at the top of the page, then it leaves the visitor alone.
  useEffect(() => {
    if (!here || met) return undefined;
    // After hiding it carries on with the next line instead of starting over.
    const first = said.current;
    const timers = TEASERS.slice(first).flatMap((line, i) => {
      const at = TEASER_AT[first + i] - (TEASER_AT[first] ?? 0) + (first ? 2000 : 0);
      return [
        setTimeout(() => {
          said.current = first + i + 1;
          setTeaser(window.scrollY < 200 ? line : null);
        }, at),
        setTimeout(() => setTeaser(null), at + TEASER_STAY[first + i]),
      ];
    });
    const onScroll = () => window.scrollY >= 200 && setTeaser(null);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('scroll', onScroll);
    };
  }, [here, met]);

  useEffect(() => {
    life.current?.setChatting(chat);
  }, [chat]);

  const setTalking = useCallback((on) => life.current?.setTalking(on), []);
  const close = useCallback(() => {
    setChat(false);
    handleRef.current?.focus({ preventScroll: true });
  }, []);
  const toggle = () => {
    setTeaser(null);
    setMet(true);
    setChat(!chat);
  };

  return (
    <>
      <canvas ref={canvasRef} className="lizard-canvas" aria-hidden="true" />
      <button
        ref={handleRef}
        type="button"
        className="lizard-handle"
        onClick={toggle}
        hidden={!here}
        aria-expanded={chat}
        aria-label="Talk to Lizanardo Da Vinci, the robot lizard"
      />
      {here && (chat || teaser) && (
        <LizardChat
          key={chat ? 'chat' : teaser}
          ref={bubbleRef}
          teaser={chat ? null : teaser}
          onOpen={toggle}
          onClose={close}
          onTongue={() => life.current?.lick()}
          setTalking={setTalking}
        />
      )}
    </>
  );
};

export default Lizard;
