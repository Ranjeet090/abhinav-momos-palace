import { FormEvent, useState } from 'react';
import { CheckCircle2, Loader2, MessageSquareText, Star } from 'lucide-react';

export function FeedbackForm() {
  const [rating, setRating] = useState(0);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submitFeedback = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (rating < 1 || rating > 5) {
      setError('Please choose a rating from 1 to 5 stars.');
      return;
    }

    setSending(true);
    try {
      const response = await fetch('/api/public/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ rating, customer_name: name.trim(), message: message.trim() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || 'Could not submit feedback.');
      setSubmitted(true);
      setRating(0);
      setName('');
      setMessage('');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not submit feedback.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-8 rounded-3xl border border-charcoal/10 bg-white p-6 shadow-card sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-saffron-light text-tomato">
          <MessageSquareText className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-2xl font-bold text-charcoal">Share Your Feedback</h3>
          <p className="mt-1 text-sm text-charcoal-muted">
            Tell us what you enjoyed and what we can improve. Your feedback is private and only restaurant admins can read it.
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="flex items-center gap-2 rounded-2xl bg-forest-light px-4 py-4 text-sm font-semibold text-forest" role="status">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Thank you! Your feedback was sent privately to the restaurant team.
          <button type="button" onClick={() => setSubmitted(false)} className="ml-auto text-xs underline">Send another</button>
        </div>
      ) : (
        <form onSubmit={submitFeedback} className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-muted">Your rating</legend>
            <div className="flex gap-1" role="radiogroup" aria-label="Rating from one to five stars">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value === 1 ? '' : 's'}`}
                  onClick={() => setRating(value)}
                  className="rounded-lg p-1.5 text-saffron-dark transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-tomato"
                >
                  <Star className={`h-7 w-7 ${value <= rating ? 'fill-saffron text-saffron-dark' : 'text-charcoal/25'}`} />
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="feedback-name" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                Name (optional)
              </label>
              <input id="feedback-name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="w-full rounded-xl border border-charcoal/15 px-3.5 py-3 text-sm focus:border-tomato focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="feedback-message" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                Feedback or suggestion
              </label>
              <textarea id="feedback-message" required minLength={5} maxLength={2000} rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="What can we do better?" className="w-full resize-y rounded-xl border border-charcoal/15 px-3.5 py-3 text-sm focus:border-tomato focus:outline-none" />
            </div>
          </div>

          {error && <p className="rounded-xl bg-tomato-light px-4 py-3 text-xs font-semibold text-tomato-dark" role="alert">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-charcoal-soft">Your review is not published on the public menu.</p>
            <button type="submit" disabled={sending} className="inline-flex items-center gap-2 rounded-full bg-tomato px-6 py-3 text-sm font-bold text-white disabled:opacity-60">
              {sending && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Feedback
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
