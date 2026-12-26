'use client';

import { getErrorMessage, submitContact } from '@/app/api/api';
import { Mail, Send } from 'lucide-react';
import { FormEvent, useState } from 'react';

export default function Contact() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        setSuccess('');

        if (!name.trim() || !email.trim()) {
            setError('Please enter your name and email address.');
            return;
        }
        if (message.trim().length < 10) {
            setError('Message must be at least 10 characters.');
            return;
        }

        setLoading(true);
        try {
            const response = await submitContact({
                name: name.trim(),
                email: email.trim(),
                message: message.trim(),
            });
            setSuccess(response.message || 'Thanks for contacting us. We will get back to you soon.');
            setName('');
            setEmail('');
            setMessage('');
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to send your message. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="shell-container mx-auto max-w-2xl py-6">
            <section className="surface p-7 sm:p-10">
                <span className="eyebrow"><Mail size={12} /> Contact</span>
                <h1 className="gradient-heading mt-4 text-4xl font-bold">We would love to hear from you.</h1>
                <p className="mt-3 text-base leading-7 text-slate-500">
                    Send us support questions, feedback, or partnership inquiries and our team will reply soon.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                    <div>
                        <label htmlFor="contact-name" className="mb-1.5 block text-sm font-semibold text-slate-700">Name</label>
                        <input
                            id="contact-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            className="soft-input w-full px-4 text-sm outline-none"
                        />
                    </div>
                    <div>
                        <label htmlFor="contact-email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
                        <input
                            id="contact-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="soft-input w-full px-4 text-sm outline-none"
                        />
                    </div>
                    <div>
                        <label htmlFor="contact-message" className="mb-1.5 block text-sm font-semibold text-slate-700">Message</label>
                        <textarea
                            id="contact-message"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="How can we help? (at least 10 characters)"
                            rows={5}
                            maxLength={2000}
                            className="soft-input w-full p-4 text-sm outline-none"
                        />
                    </div>

                    {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
                    {success && <p role="status" className="text-sm font-medium text-blue-700">{success}</p>}

                    <button type="submit" disabled={loading} className="primary-button w-full sm:w-auto">
                        <Send size={15} />
                        {loading ? 'Sending...' : 'Send message'}
                    </button>
                </form>
            </section>
        </div>
    );
}
