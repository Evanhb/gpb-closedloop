import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import AppRouter from './router';
import ChatPanel from './components/Chat/ChatPanel';

const theme = createTheme({
  palette: { primary: { main: '#1976d2' } },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AppRouter />
        <ChatPanel />
      </BrowserRouter>
    </ThemeProvider>
  );
}
