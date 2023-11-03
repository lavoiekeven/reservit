import { Grid, TextField, MenuItem, InputAdornment, IconButton, List, ListItem, ListItemText, Typography, Paper } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { useState } from 'react';

type Props = {
    prices: { start_date: Date, end_date: Date, unit_price: number }[],
    onChange: (newPrices: { start_date: Date, end_date: Date, unit_price: number }[]) => void
};

const VariablePricePicker = (props: Props) => {

    const [day, setDay] = useState<any>(1);
    const [month, setMonth] = useState<any>(1);
    const [price, setPrice] = useState<any>(0);

    const handleAddPrice = () => {
        /*let newPrices = [...props.prices];
        let found = false;
        newPrices.forEach((item: any) => {
            if (item.startDayMonth === month.toString() + "/" + day.toString()) {
                item.price = price;
                found = true;
            }
        })
        if (!found) {
            newPrices.push({ startDayMonth: month.toString() + "/" + day.toString(), price });
            newPrices = newPrices.sort((a, b) => {
                let as = a.startDayMonth.split('/');
                let bs = b.startDayMonth.split('/');

                let cp = parseInt(as[0]) - parseInt(bs[0]);
                if (cp === 0)
                    cp = parseInt(as[1]) - parseInt(bs[1]);
                return cp;
            });
        }
        props.onChange(newPrices);*/
    }

    const handleRemovePrice = (startDayMonth: string) => {
        let newPrices = props.prices.filter((item: any) => item.startDayMonth !== startDayMonth);
        props.onChange(newPrices);
    }

    const formatDayMonth = (startDayMonth: string) => {
        let dayMonth = startDayMonth.split('/');
        return dayMonth[1] + ' ' + i18next.t('Months.' + dayMonth[0]);
    }

    return <Grid item xs={12} >
        <Paper sx={{ pl: 1, px: 1, pb: 1, borderRadius: 1 }}>
            <Grid item xs={12} sx={{ mt: 0, mb: 1, p: 0, height: 10 }}>
                <Typography variant='caption' color='text.secondary'>{i18next.t('SellingModelEditor.variablePrices')}</Typography>
            </Grid>
            <List sx={{ minHeight: 200 }}>
                {/*
                    props.prices.length ?
                        props.prices.map(({ startDayMonth, price }) => {
                            return <ListItem secondaryAction={<IconButton edge="end" aria-label="delete" onClick={e => handleRemovePrice(startDayMonth)}><DeleteIcon /></IconButton>}
                                dense sx={{ border: 1, borderColor: 'grey.500', borderRadius: 1, mb: 1 }}>
                                <ListItemText primary={i18next.t('SellingModelEditor.startDate') + ' ' + formatDayMonth(startDayMonth) + ' - ' + price + '$'} />
                            </ListItem>
                        })
                        :
                        <ListItem dense>
                            <ListItemText primary={i18next.t('SellingModelEditor.msgAddPrice')} sx={{ color: 'text.disabled' }} />
                        </ListItem>
                    */}
            </List>
            <Grid container xs={12} sx={{ borderTop: 1, pt: 1, borderColor: 'text.disabled' }}>
                <Grid item xs={3}>
                    <TextField name="day" fullWidth label={i18next.t('SellingModelEditor.day')} size='small'
                        value={day} onChange={e => setDay(e.target.value)} variant="outlined" select>
                        {Array.from(Array(31).keys()).map((i) => <MenuItem key={i + 1} value={i + 1}>{i + 1}</MenuItem>)}
                    </TextField>
                </Grid>
                <Grid item xs={4}>
                    <TextField name="month" fullWidth label={i18next.t('SellingModelEditor.month')} size='small'
                        value={month} onChange={e => setMonth(e.target.value)} variant="outlined" select>
                        {Array.from(Array(12).keys()).map((i) => <MenuItem key={i + 1} value={i + 1}>{i18next.t('Months.' + (i + 1))}</MenuItem>)}
                    </TextField>
                </Grid>
                <Grid item xs={4}>
                    <TextField id="price" fullWidth label={i18next.t('SellingModelEditor.price')} size='small'
                        value={price} onChange={(e) => setPrice(e.target.value ? (parseInt(e.target.value)) : null)} variant="outlined"
                        InputProps={{
                            startAdornment: <InputAdornment position="start">$</InputAdornment>,
                        }} />
                </Grid>
                <Grid item xs={1}>
                    <IconButton aria-label="addPrice" onClick={handleAddPrice} size='large'>
                        <AddIcon />
                    </IconButton>
                </Grid>
            </Grid>
        </Paper>
    </Grid>;
};

export default VariablePricePicker;
