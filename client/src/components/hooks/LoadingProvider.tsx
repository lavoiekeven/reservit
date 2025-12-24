import { Dialog, CircularProgress, Box } from '@mui/material';
import React, {
    createContext,
    useContext,
    useRef,
    useState
} from 'react';

interface LoadingContextType {
    loading: boolean;
    showLoading: () => void;
    hideLoading: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

const SHOW_DELAY_MS = 1000;

export const LoadingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [state, setState] = useState({ loading: false, showLoadingState: false });

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const showLoading = () => {
        if (state.loading) return;

        setState({ loading: true, showLoadingState: false });

        timerRef.current = setTimeout(() => {
            setState({ loading: true, showLoadingState: true });
        }, SHOW_DELAY_MS);
    };

    const hideLoading = () => {

        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }

        setState({ loading: false, showLoadingState: false });
    };

    return (
        <LoadingContext.Provider value={{ loading: state.loading, showLoading, hideLoading }}>
            {children}
            <Dialog open={state.showLoadingState}>
                <Box sx={{ p: 5 }}>
                    <CircularProgress size="30px" />
                </Box>
            </Dialog>
        </LoadingContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLoading = () => {
    const context = useContext(LoadingContext);
    if (!context) {
        throw new Error('useLoading must be used within a LoadingProvider');
    }
    return context;
};

