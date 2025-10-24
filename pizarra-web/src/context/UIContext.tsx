// src/context/UIContext.tsx
import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

type UIContextType = {
    mostrarModal: boolean;
    setMostrarModal: React.Dispatch<React.SetStateAction<boolean>>;
    email: string;
    setEmail: React.Dispatch<React.SetStateAction<string>>;
    clearEmail: () => void;
};

const UIContext = createContext<UIContextType | undefined>(undefined);

const UIProvider = ({ children }: { children: ReactNode }) => {
    const [mostrarModal, setMostrarModal] = useState(false);

    // Estado email inicial desde localStorage
    const [email, setEmail] = useState<string>(() => {
        return localStorage.getItem("email") || "";
    });

    // Sincroniza automáticamente con localStorage
    useEffect(() => {
        if (email) {
            localStorage.setItem("email", email);
        } else {
            localStorage.removeItem("email");
        }
    }, [email]);

    // Función para limpiar el email (logout o sesión expirada)
    const clearEmail = () => {
        setEmail("");
        localStorage.removeItem("email");
    };

    return (
        <UIContext.Provider
            value={{
                mostrarModal,
                setMostrarModal,
                email,
                setEmail,
                clearEmail,
            }}
        >
            {children}
        </UIContext.Provider>
    );
};

const useUI = () => {
    const context = useContext(UIContext);
    if (!context) {
        throw new Error("useUI debe usarse dentro de UIProvider");
    }
    return context;
};

export { UIProvider, useUI };
