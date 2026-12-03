import React from 'react';
import { ExternalLink } from 'lucide-react';

export const SUPPORT_WHATSAPP_NUMBER = '584122043849';
export const SUPPORT_WHATSAPP_MESSAGE = 'Hola equipo de Bitobbu, necesito ayuda con soporte.';
export const SUPPORT_WHATSAPP_URL = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(SUPPORT_WHATSAPP_MESSAGE)}`;

function WhatsAppIcon({ className = 'w-4 h-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className={className}
        >
            <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.96L0 24l6.32-1.66a11.87 11.87 0 0 0 5.74 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.75.98 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.25c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
        </svg>
    );
}

export default function SupportWhatsAppLink({
    variant = 'navbar',
    collapsed = false,
    onClick,
    className = '',
}) {
    if (variant === 'sidebar') {
        return (
            <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClick}
                title="Soporte por WhatsApp"
                aria-label="Soporte por WhatsApp"
                className={`flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    collapsed
                        ? 'justify-center bg-[#25D366]/15 text-[#128C7E] dark:text-[#25D366] hover:bg-[#25D366] hover:text-white'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-[#25D366] hover:text-white hover:border-[#25D366]'
                } ${className}`}
            >
                <WhatsAppIcon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && (
                    <>
                        <span className="flex-1 whitespace-nowrap">Soporte</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-75 flex-shrink-0" />
                    </>
                )}
            </a>
        );
    }

    if (variant === 'floating') {
        return (
            <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClick}
                title="Soporte por WhatsApp"
                aria-label="Soporte por WhatsApp"
                className={`hidden lg:flex fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white items-center justify-center shadow-lg shadow-[#25D366]/35 hover:scale-105 active:scale-95 transition-all duration-200 ${className}`}
            >
                <WhatsAppIcon className="w-7 h-7" />
            </a>
        );
    }

    if (variant === 'drawer') {
        return (
            <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClick}
                aria-label="Soporte por WhatsApp"
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-sm transition-colors ${className}`}
            >
                <WhatsAppIcon className="w-5 h-5 flex-shrink-0" />
                <span>Soporte por WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85 flex-shrink-0" />
            </a>
        );
    }

    return (
        <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClick}
            title="Soporte por WhatsApp"
            aria-label="Soporte por WhatsApp"
            className={`inline-flex items-center justify-center gap-2 h-9 px-2.5 sm:px-3.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold shadow-sm transition-colors flex-shrink-0 ${className}`}
        >
            <WhatsAppIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px] flex-shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Soporte</span>
        </a>
    );
}

