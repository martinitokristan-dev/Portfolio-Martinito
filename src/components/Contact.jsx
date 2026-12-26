import { useState } from 'react';
import './Contact.css';

const ENDPOINT = 'https://formsubmit.co/ajax/kristanmartinito2003@gmail.com';

const Contact = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle'); // idle, sending, sent, error

  const send = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, message, _subject: 'New Portfolio Message!' }),
      });
      if (!response.ok) throw new Error(`Form service returned ${response.status}`);
      setStatus('sent');
      setEmail('');
      setMessage('');
    } catch {
      setStatus('error');
    }
  };

  const busy = status === 'sending';

  return (
    <section id="contact" className="contact">
      <div>
        <h2 className="view-title">Contact</h2>
        <p className="contact-lead">
          Tell me what you want to build, and I&apos;ll get back to you as soon as possible.
        </p>
      </div>
      <form className="contact-form" onSubmit={send}>
        <label htmlFor="email">Your email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={busy}
        />
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          disabled={busy}
        />
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'Sending message' : 'Send message'}
        </button>
        <p className="contact-status" role="status">
          {status === 'sent' && 'Message sent. Thanks for reaching out.'}
          {status === 'error' && 'Your message wasn’t sent. Check your connection and send it again.'}
        </p>
      </form>
    </section>
  );
};

export default Contact;
