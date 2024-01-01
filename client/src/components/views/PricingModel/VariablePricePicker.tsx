import { Grid, TextField, MenuItem, InputAdornment, IconButton, List, ListItem, ListItemText, Typography, Paper } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { useState } from 'react';
import moment from 'moment';
import { DatePicker } from '@mui/x-date-pickers';
import { Schedule } from '../../../types/ScheduleAvailability';

type UnitPriceSchedule = { start_date: Date, end_date: Date, unit_price: number };
type Props = {
    custom_unit_prices: UnitPriceSchedule[],
    onChange: (newPrices: UnitPriceSchedule[]) => void
};

const VariablePricePicker = (props: Props) => {

    const [startDate, setStartDate] = useState<Date>(moment().toDate());
    const [endDate, setEndDate] = useState<Date>(moment().toDate());
    const [price, setPrice] = useState<any>(0);

    function FindOverLappingDates(startDateA: Date, endDateA: Date, startDateB: Date, endDateB: Date): Schedule | null {

        if ((endDateA < startDateB) || (startDateA > endDateB)) {
            return null
        }

        var overlappingDates = {
            start_date: startDateA <= startDateB ? startDateB : startDateA,
            end_date: endDateA <= endDateB ? endDateA : endDateB
        }

        return overlappingDates;
    }

    const handleAddPrice = () => {
        let newPrices = [...props.custom_unit_prices];
        let found = false;
        newPrices.forEach((item: UnitPriceSchedule) => {
            if (FindOverLappingDates(item.start_date, item.end_date, startDate, endDate) != null)
                found = true;
        })
        if (!found) {
            newPrices.push({
                start_date: startDate,
                end_date: endDate,
                unit_price: price
            });
        }
        props.onChange(newPrices);
    }

    const handleRemovePrice = (start_date: Date) => {
        let newPrices = props.custom_unit_prices.filter((item: any) => item.start_date !== start_date);
        props.onChange(newPrices);
    }

    return <Grid item xs={12} >
        <Paper sx={{ pl: 1, px: 1, pb: 1, borderRadius: 1 }}>
            <Grid item xs={12} sx={{ mt: 0, mb: 1, p: 0, height: 10 }}>
                <Typography variant='caption' color='text.secondary'>{i18next.t('SellingModelEditor.variablePrices')}</Typography>
            </Grid>
            <List sx={{ minHeight: 200 }}>
                {
                    props.custom_unit_prices.length ?
                        props.custom_unit_prices.map(({ start_date, end_date, unit_price }) => {
                            return <ListItem secondaryAction={<IconButton edge="end" aria-label="delete" onClick={e => handleRemovePrice(start_date)}><DeleteIcon /></IconButton>}
                                dense sx={{ border: 1, borderColor: 'grey.500', borderRadius: 1, mb: 1 }}>
                                <ListItemText primary={'(' + moment(start_date).format('YYYY-MM-DD') + ' - ' + moment(end_date).format('YYYY-MM-DD') + ') - ' + unit_price + '$'} />
                            </ListItem>
                        })
                        :
                        <ListItem dense>
                            <ListItemText primary={i18next.t('SellingModelEditor.msgAddPrice')} sx={{ color: 'text.disabled' }} />
                        </ListItem>
                }
            </List>
            <Grid container xs={12} sx={{ borderTop: 1, pt: 1, borderColor: 'text.disabled' }}>
                <Grid item xs={2}>
                    <TextField id="price" fullWidth label={i18next.t('SellingModelEditor.price')} size='small'
                        value={price} onChange={(e) => setPrice(e.target.value ? (parseInt(e.target.value)) : null)} variant="outlined"
                        InputProps={{
                            startAdornment: <InputAdornment position="start">$</InputAdornment>,
                        }} sx={{ pr: 1 }} />
                </Grid>
                <Grid item xs={4}>
                    <DatePicker openTo="year" views={['year', 'month', 'day']} label={i18next.t('MultipleDateRangePicker.from')}
                        value={startDate} onChange={(newValue: any) => setStartDate(newValue)} inputFormat='yyyy-MM-dd'
                        renderInput={(params: any) => <TextField  {...params} helperText={null} size='small' sx={{ pr: 1 }} />}
                    /></Grid>
                <Grid item xs={4}>
                    <DatePicker disabled={startDate === null}
                        openTo="year" views={['year', 'month', 'day']} label={i18next.t('MultipleDateRangePicker.to')}
                        value={endDate} onChange={(newValue: any) => setEndDate(newValue)} inputFormat='yyyy-MM-dd'
                        renderInput={(params: any) => <TextField {...params} helperText={null} size='small' sx={{ pr: 1 }} />}
                    />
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
