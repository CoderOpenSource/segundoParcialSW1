import { ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css'; // 👈 Importante el estilo
import AppRouter from "./routes/AppRouter";
import { UIProvider } from "./context/UIContext";

function App() {
    return (
        <UIProvider>
            <>
                <AppRouter />
                <ToastContainer
                    position="top-right"
                    autoClose={4000}
                    hideProgressBar={false}
                    newestOnTop={false}
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="colored" // También puedes usar "light" o "dark"
                />
            </>
        </UIProvider>
    );
}

export default App;
