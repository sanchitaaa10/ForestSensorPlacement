import { Toaster } from 'react-hot-toast';
import { FireflyCursor } from './components/ui/FireflyCursor';
import ForestDashboard from './pages/ForestDashboard';

export default function App() {
  return (
    <>
      <FireflyCursor />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1B110B',
            color: '#FFF7ED',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            fontSize: '12px',
          },
        }}
      />
      <ForestDashboard />
    </>
  );
}
