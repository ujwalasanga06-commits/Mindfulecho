import React from 'react';
import { 
  X, 
  ShieldCheck, 
  Lock, 
  Key, 
  Database, 
  Server, 
  CheckCircle2, 
  AlertTriangle,
  Code,
  FileCheck
} from 'lucide-react';

interface SecurityThreatModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

export const SecurityThreatModal: React.FC<SecurityThreatModalProps> = ({
  isOpen,
  onClose,
  userId,
}) => {
  if (!isOpen) return null;

  const threatZones = [
    {
      zone: '1. Input Surfaces',
      risk: 'Malicious audio payloads, prompt injection in reflections, oversized blobs.',
      countermeasure: 'Strict zod schema parsing, base64 payload stripping, undefined sanitization, and MIME-type verification.',
      status: 'Protected',
    },
    {
      zone: '2. Planning & Reasoning',
      risk: 'System prompt injection attempt to bypass Socratic persona or leak memory.',
      countermeasure: 'System-instruction isolation, immutable role delimiters, strict output JSON schema enforcement.',
      status: 'Protected',
    },
    {
      zone: '3. Tool & Execution',
      risk: 'Arbitrary server execution or unauthorized external API calls.',
      countermeasure: 'Zero client-exposed API keys, server-authoritative Express proxy, fallback ladder model handling.',
      status: 'Protected',
    },
    {
      zone: '4. Memory & State',
      risk: 'Cross-user journal reflection leakage and unauthorized reads/writes.',
      countermeasure: 'Strict owner-bound path checks (request.auth.uid == userId), immutable user IDs, zero public collections.',
      status: 'Protected',
    },
    {
      zone: '5. Inter-System Comm',
      risk: 'Gemini API key leakage in browser network traces or GitHub repos.',
      countermeasure: 'Secret Manager dynamic environment binding (process.env.GEMINI_API_KEY) exclusively server-side.',
      status: 'Protected',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center justify-between bg-gradient-to-r from-emerald-900 to-stone-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-bold">
                Security Architecture & Threat Model
              </h2>
              <p className="text-xs text-stone-300">
                OWASP LLM & Cloud Run Hardened | Strict Owner-Bound Firestore Isolation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* User Isolation Badge */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-emerald-950">Active Authenticated UID Scope</h4>
                <p className="text-xs font-mono text-emerald-800 font-semibold">{userId}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-200/80 text-emerald-900 font-mono text-xs font-bold">
              MATCH: request.auth.uid == userId
            </span>
          </div>

          {/* 5 Threat Zones Table */}
          <div className="space-y-3">
            <h3 className="font-serif-display font-bold text-sm text-stone-900 uppercase tracking-wider">
              Agentic Threat Model Matrix (5 Threat Zones)
            </h3>

            <div className="border border-stone-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-stone-100/80 text-stone-700 font-bold border-b border-stone-200">
                  <tr>
                    <th className="p-3">Threat Zone</th>
                    <th className="p-3">Identified Risk</th>
                    <th className="p-3">Implemented Countermeasure</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {threatZones.map((t, idx) => (
                    <tr key={idx} className="hover:bg-stone-50/60">
                      <td className="p-3 font-bold text-stone-900 whitespace-nowrap">{t.zone}</td>
                      <td className="p-3 text-stone-600">{t.risk}</td>
                      <td className="p-3 text-stone-800 font-medium">{t.countermeasure}</td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Security Rules Preview */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
              <Code className="w-4 h-4 text-teal-600" />
              <span>Hardened `firestore.rules` (Zero Insecure Defaults)</span>
            </h4>
            <pre className="p-4 rounded-xl bg-stone-950 text-emerald-400 text-[11px] font-mono leading-relaxed overflow-x-auto border border-stone-800">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      
      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      match /summaries/{summaryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}`}
            </pre>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            Acknowledge & Close
          </button>
        </div>

      </div>
    </div>
  );
};
