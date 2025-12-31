import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    List,
    ListItem,
    ListItemText,
    Typography
} from '@mui/material';
import { useTranslation } from 'react-i18next';

export interface PlaceholdersInfoDialogProps {
    open: boolean;
    onClose: () => void;
}

const placeholders: { key: string }[] = [
    { key: 'company_name' },
    { key: 'company_email' },
    { key: 'company_website' },
    { key: 'company_phone' },

    { key: 'new_reservations' },

    { key: 'customer_name' },

    { key: 'reservation_ref' },
    { key: 'reservation_start_date' },
    { key: 'reservation_end_date' },

    { key: 'invoice_number' },
    { key: 'invoice_url' },

    { key: 'resource_name' },
    { key: 'resource_note' }
];

export const PlaceholdersInfoModal = ({
    open,
    onClose
}: PlaceholdersInfoDialogProps) => {
    const { t } = useTranslation();

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
        >
            <DialogTitle>
                {t('PlaceholdersDialog.title')}
            </DialogTitle>

            <DialogContent dividers>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {t('PlaceholdersDialog.description')}
                </Typography>

                <List dense>
                    {placeholders.map((p) => (
                        <ListItem key={p.key}>
                            <ListItemText
                                primary={
                                    <Typography fontFamily="monospace">
                                        [{p.key}]
                                    </Typography>
                                }
                                secondary={t(`Placeholders.${p.key}`)}
                            />
                        </ListItem>
                    ))}
                </List>
            </DialogContent>

            <DialogActions>
                <Button onClick={onClose} variant="contained">
                    {t('Buttons.close')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
