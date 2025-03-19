import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, MenuItem, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import { Trans } from 'react-i18next';
import { LineItem } from '../../../../types/Reservation';

type Props = {
    lineItem: LineItem | null,
    onChange: (newLineItem: LineItem) => void
    onClose: () => void
};

const LineItemEditorModal = (props: Props) => {

    const [description, setDescription] = React.useState('');
    const [quantity, setQuantity] = React.useState('');
    const [unitPrice, setUnitPrice] = React.useState('');
    const [totalPrice, setTotalPrice] = React.useState('');

    return (
        <Dialog open={props.lineItem ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{<Trans i18nKey='ReservationEditorModal.titleEdit' />}</DialogTitle>
            <DialogContent>
                <Box sx={{ p: 2 }}>

                    <TextField id="name" label={i18next.t('SellingModelEditor.name')} size='small' value={name} onChange={e => setName(e.target.value)}
                        variant="outlined" sx={{}} />
                    <TextField id="name" label={i18next.t('SellingModelEditor.name')} size='small' value={name} onChange={e => setName(e.target.value)}
                        variant="outlined" sx={{}} />
                    <TextField id="name" label={i18next.t('SellingModelEditor.name')} size='small' value={name} onChange={e => setName(e.target.value)}
                        variant="outlined" sx={{}} />
                    <TextField id="ratioPrice" label={i18next.t('SellingModelEditor.value')} size='small' value={priceValue} onChange={e => setPriceValue(e.target.value)}
                        variant="outlined" sx={{ pl: 1, pr: 1, width: 150 }} type='number' />
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => props.onClose()} color="primary" />
            </DialogActions>
        </Dialog>
};

export default LineItemEditorModal;
