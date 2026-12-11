import { BrowserRouter } from 'react-router-dom';
import { ClickSpark } from './components/reactbits/ClickSpark';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppRouter } from './routes/AppRouter';

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ClickSpark
            fullscreen
            sparkColor={['#a78bfa', '#2dd4bf', '#c084fc']}
            sparkSize={10}
            sparkRadius={18}
            sparkCount={8}
            duration={420}
          >
            <AppRouter />
          </ClickSpark>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
