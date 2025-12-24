import { Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, TextField, Typography } from '@mui/material';
import Decimal from 'decimal.js';
import i18next from 'i18next';
import React from 'react';
import { Trans } from 'react-i18next';
import { LineItem } from '../../../../types/Reservation';

type Props = {
    lineIdx: number | null,
    lineItem: LineItem | null,
    onChange: (lineIdx: number | null, newLineItem: LineItem) => void
    onClose: () => void
};

const LineItemEditorModal = (props: Props) => {

    const [description, setDescription] = React.useState('');
    const [quantity, setQuantity] = React.useState<any>(1);
    const [unitAmountExcludingTax, setUnitAmountExcludingTax] = React.useState<any>(0);
    const [totalPrice, setTotalPrice] = React.useState(0);
    const [taxable, setTaxable] = React.useState(true);

    React.useEffect(() => {
        if (props.lineItem) {
            setDescription(props.lineItem.description);
            setQuantity(props.lineItem.quantity);
            setUnitAmountExcludingTax(Decimal(props.lineItem.unit_amount_excluding_tax).div(100).toNumber());
            setTaxable(props.lineItem.taxable === false ? false : true);
        }
    }, [props.lineItem]);

    React.useEffect(() => {
        if (quantity && unitAmountExcludingTax)
            setTotalPrice(Decimal(quantity).mul(Decimal(unitAmountExcludingTax)).toNumber());
        else
            setTotalPrice(0);
    }, [quantity, unitAmountExcludingTax]);

    const handleSave = () => {
        if (props.lineItem) {
            const newLineItem = {
                description,
                quantity,
                unit_amount_excluding_tax: Decimal(unitAmountExcludingTax).mul(100).toNumber(),
                amount_excluding_tax: Decimal(totalPrice).mul(100).toNumber(),
                taxable
            };
            props.onChange(props.lineIdx, newLineItem);
        }
    }

    return (
        <Dialog open={props.lineItem ? true : false} maxWidth='md' fullWidth>
            <DialogTitle id="form-dialog-title">{<Trans i18nKey='LineItemEditor.title' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={2} alignItems="center" sx={{ p: 1 }}>
                    <Grid size={{ xs: 12, sm: 8 }}>
                        <TextField id="name" label={i18next.t('LineItemEditor.description')} size='small' fullWidth value={description} onChange={e => setDescription(e.target.value)}
                            variant="outlined" sx={{}} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 2 }}>
                        <TextField id="name" label={i18next.t('LineItemEditor.quantity')} size='small' type='number' fullWidth value={quantity} onChange={e => setQuantity(e.target.value)}
                            variant="outlined" sx={{}} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 2 }}>
                        <TextField id="name" label={i18next.t('LineItemEditor.unitAmountExcludingTax')} size='small' type='number' fullWidth value={unitAmountExcludingTax} onChange={e => setUnitAmountExcludingTax(e.target.value)}
                            variant="outlined" sx={{}} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 12 }}>
                        <FormControlLabel control={<Checkbox checked={taxable} onChange={e => setTaxable(e.target.checked)} />} label={i18next.t('LineItemEditor.taxable')} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 12 }} sx={{ borderTop: '1px solid #ccc' }}>
                        <Typography variant='h6' display={'inline-flex'} sx={{ p: 1 }}>{i18next.t('LineItemEditor.total') + ": " + totalPrice.toFixed(2)} $</Typography>
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleSave} color="primary"><Trans i18nKey='Buttons.save' /></Button>
                <Button onClick={() => props.onClose()} color="primary"><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog>
    );
};

export default LineItemEditorModal;
