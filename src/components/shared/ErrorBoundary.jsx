import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('Uncaught UI error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                    <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center space-y-4">
                        <div className="w-12 h-12 bg-[#0B2046] text-[#D2FC31] rounded-xl flex items-center justify-center mx-auto font-extrabold text-2xl">
                            B
                        </div>
                        <h2 className="text-xl font-bold text-[#0B2046]">
                            Ocurrió un problema inesperado en la pantalla
                        </h2>
                        <p className="text-sm text-slate-600">
                            Esto suele ocurrir si una extensión o el traductor automático del navegador modificó la página. Recarga para continuar.
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="w-full h-11 rounded-xl bg-[#D2FC31] hover:bg-[#c4ed2d] text-[#0B2046] font-bold text-sm transition-colors"
                        >
                            Recargar página
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

