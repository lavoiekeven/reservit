import { Grid, Typography, Chip, IconButton, Popover, Button, TextField, Box, Paper } from '@mui/material';
import AddIcon from '@mui/icons-material/Add'
import i18next from 'i18next';
import React from 'react';
import { Trans } from 'react-i18next';
import moment from 'moment';
import { useNotify } from '../../Notify/NotifyProvider';
//import { DatePicker } from '@mui/x-date-pickers';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Schedule } from '../../../types/ScheduleAvailability';

type Props = {
    dates: Schedule[],
    onChange: (newDates: Schedule[]) => void
};

const MultipleDateRangePicker = (props: Props) => {
    const notify = useNotify();

    const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);
    const [startDate, setStartDate] = React.useState<Date | null>(null);
    const [endDate, setEndDate] = React.useState<Date | null>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleAddDateRange = () => {
        handleClose();

        let startDateToAdd = moment(startDate).startOf('day').toDate();
        let endDateToAdd = moment(endDate ? endDate : startDate).endOf('day').toDate();
        let endDateToCheck = moment(endDateToAdd).add(1, 'minute').startOf('day').toDate();

        let added = false;
        for (let date of props.dates) {
            let normalizedEndDate = moment(date.end_date).add(1, 'minute').startOf('day').toDate();
            if (date.start_date <= startDateToAdd && normalizedEndDate >= endDateToCheck) {
                added = true; // Smaller than what exists.
            }
            else if (date.start_date <= startDateToAdd && normalizedEndDate >= startDateToAdd && normalizedEndDate <= endDateToCheck) {
                date.end_date = endDateToAdd;
                added = true; // endDate Bigger
            }
            else if (date.start_date <= endDateToCheck && normalizedEndDate >= endDateToCheck && date.start_date >= startDateToAdd) {
                date.start_date = startDateToAdd;
                added = true; // endDate Bigger
            }
            if (date.start_date >= startDateToAdd && normalizedEndDate <= endDateToCheck) {
                date.start_date = startDateToAdd;
                date.end_date = endDateToAdd;
                added = true; // Bigger than what exists.
            }
        }

        if (!added)
            props.dates.push({ start_date: startDateToAdd, end_date: endDateToAdd });

        let newDates = props.dates.sort((a, b) => { return a.start_date.getTime() - b.start_date.getTime(); })
        //check over lapping date
        let newDates2 = []
        for (let idx = 0; idx < newDates.length; idx++) {
            if (idx > 0) {
                if (newDates2[idx - 1].end_date > newDates[idx].start_date) {
                    if (newDates2[idx - 1].end_date < newDates[idx].end_date)
                        newDates2[idx - 1].end_date = newDates[idx].end_date;
                }
                else
                    newDates2.push(newDates[idx]);
            }
            else
                newDates2.push(newDates[idx]);
        }

        props.onChange(newDates2);
        setStartDate(null);
        setEndDate(null);
    }

    const handleSetEndDate = (newDate: Date | null) => {
        if (newDate && startDate && newDate > startDate)
            setEndDate(newDate);
        else
            setEndDate(startDate);
    }

    const handleDeleteChip = (entryToRemove: Schedule) => {
        let newDates = props.dates.filter(item => (item.start_date != entryToRemove.start_date && item.start_date != entryToRemove.end_date));
        props.onChange(newDates);
    }

    const open = Boolean(anchorEl);
    const id = open ? 'simple-popover' : undefined;
    return (<Paper sx={{ pl: 1, px: 1, pb: 1, borderRadius: 1, width: '100%' }}>
        < Grid container>

            <Grid item xs={12} sx={{ mt: 0, mb: 1, p: 0, height: 10 }}>
                <Typography variant='caption' color='text.secondary'>{i18next.t('SellingModelEditor.exceptions')}</Typography>
            </Grid>
            <Grid item xs={12} sx={{ mt: 1, height: 100 }}>
                {
                    props.dates.map(item => {
                        let formattedDate = moment(item.start_date).format('YYYY-MM-DD');
                        if (item.end_date && moment(item.start_date).add(1, 'day') < moment(item.end_date))
                            formattedDate += ' - ' + moment(item.end_date).format('YYYY-MM-DD');
                        return <Chip color='warning' label={formattedDate} sx={{ mr: 1, mb: 1 }} onDelete={(e) => handleDeleteChip(item)} />;
                    })
                }
            </Grid>

            <Grid item xs={11} />
            <Grid item xs={1}>
                <IconButton aria-label="addPrice" onClick={handleClick} size='large' >
                    <AddIcon />
                </IconButton>
                <Popover id={id} open={open} anchorEl={anchorEl} onClose={handleClose}
                    anchorOrigin={{ vertical: 'center', horizontal: 'center' }}
                    transformOrigin={{ vertical: 'center', horizontal: 'center' }}>
                    < Grid container sx={{ p: 2 }} spacing={1}>
                        <Grid item xs={12}>
                            <DatePicker openTo="year" views={['year', 'month', 'day']} label={i18next.t('MultipleDateRangePicker.from')}
                                value={startDate} onChange={(newValue: any) => setStartDate(newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params: any) => <TextField  {...params} helperText={null} size='small' sx={{ width: 100 }} />}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <DatePicker disabled={startDate === null}
                                openTo="year" views={['year', 'month', 'day']} label={i18next.t('MultipleDateRangePicker.to')}
                                value={endDate} onChange={(newValue: any) => handleSetEndDate(newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params: any) => <TextField {...params} helperText={null} size='small' sx={{ width: 100 }} />}
                            />
                        </Grid>
                        <Grid item xs={12}><Button variant='contained' color='primary' onClick={handleAddDateRange}><Trans i18nKey='buttons.add' /></Button></Grid>

                    </Grid>
                </Popover>
            </Grid>
        </Grid >
    </Paper>);
};

export default MultipleDateRangePicker;
