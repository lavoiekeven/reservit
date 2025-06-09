import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, MenuItem, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { use } from 'react';
import { Trans } from 'react-i18next';
import { LineItem } from '../../../../types/Reservation';

type Props = {
    lineIdx: any,
    lineItem: LineItem | null,
    onChange: (lineIdx: any, newLineItem: LineItem) => void
    onClose: () => void
};

const LineItemEditorModal = (props: Props) => {

    const [description, setDescription] = React.useState('');
    const [quantity, setQuantity] = React.useState<any>(1);
    const [unitAmountExcludingTax, setUnitAmountExcludingTax] = React.useState<any>(0);
    const [totalPrice, setTotalPrice] = React.useState(0);

    React.useEffect(() => {
        if (props.lineItem) {
            setDescription(props.lineItem.description);
            setQuantity(props.lineItem.quantity);
            setUnitAmountExcludingTax(props.lineItem.unit_amount_excluding_tax / 100);
        }
    }, [props.lineItem]);

    React.useEffect(() => {
        setTotalPrice(parseInt(quantity) * parseFloat(unitAmountExcludingTax));
    }, [quantity, unitAmountExcludingTax]);

    const handleSave = () => {
        if (props.lineItem) {
            const newLineItem = {
                description,
                quantity,
                unit_amount_excluding_tax: unitAmountExcludingTax * 100,
                amount_excluding_tax: totalPrice * 100
            };
            props.onChange(props.lineIdx, newLineItem);
        }
    }

    return (
        <Dialog open={props.lineItem ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{<Trans i18nKey='LinetemEditor.title' />}</DialogTitle>
            <DialogContent>
                <Box sx={{ p: 2 }}>
                    <TextField id="name" label={i18next.t('LinetemEditor.description')} size='small' value={description} onChange={e => setDescription(e.target.value)}
                        variant="outlined" sx={{}} />
                    <TextField id="name" label={i18next.t('LinetemEditor.quantity')} size='small' type='number' value={quantity} onChange={e => setQuantity(e.target.value)}
                        variant="outlined" sx={{ px: 1 }} />
                    <TextField id="name" label={i18next.t('LinetemEditor.unitAmountExcludingTax')} size='small' type='number' value={unitAmountExcludingTax} onChange={e => setUnitAmountExcludingTax(e.target.value)}
                        variant="outlined" sx={{ px: 1 }} />
                    <Typography variant='h6' display={'inline-flex'} sx={{ p: 1 }}>{totalPrice} $</Typography>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleSave} color="primary"><Trans i18nKey='Buttons.save' /></Button>
                <Button onClick={() => props.onClose()} color="primary"><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog>
    );
};

export default LineItemEditorModal;
