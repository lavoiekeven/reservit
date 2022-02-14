import { Grid, Typography, Chip, IconButton, Popover, Button, TextField, Box, Paper } from '@mui/material';
import AddIcon from '@mui/icons-material/Add'
import i18next from 'i18next';
import React from 'react';
import { Trans } from 'react-i18next';
import { LocalizationProvider, DatePicker } from '@mui/lab';
import AdapterDateFns from '@mui/lab/AdapterDateFns';
import moment from 'moment';
import { useNotify } from '../../Notify/NotifyProvider';

type Props = {
    dates: { startDate: Date, endDate: Date }[],
    onChange: (newDates: { startDate: Date, endDate: Date }[]) => void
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
            let normalizedEndDate = moment(date.endDate).add(1, 'minute').startOf('day').toDate();
            if (date.startDate <= startDateToAdd && normalizedEndDate >= endDateToCheck) {
                added = true; // Smaller than what exists.
            }
            else if (date.startDate <= startDateToAdd && normalizedEndDate >= startDateToAdd && normalizedEndDate <= endDateToCheck) {
                date.endDate = endDateToAdd;
                added = true; // endDate Bigger
            }
            else if (date.startDate <= endDateToCheck && normalizedEndDate >= endDateToCheck && date.startDate >= startDateToAdd) {
                date.startDate = startDateToAdd;
                added = true; // endDate Bigger
            }
            if (date.startDate >= startDateToAdd && normalizedEndDate <= endDateToCheck) {
                date.startDate = startDateToAdd;
                date.endDate = endDateToAdd;
                added = true; // Bigger than what exists.
            }
        }

        if (!added)
            props.dates.push({ startDate: startDateToAdd, endDate: endDateToAdd });

        let newDates = props.dates.sort((a, b) => { return a.startDate.getTime() - b.startDate.getTime(); })
        //check over lapping date
        let newDates2 = []
        for (let idx = 0; idx < newDates.length; idx++) {
            if (idx > 0) {
                if (newDates2[idx - 1].endDate > newDates[idx].startDate) {
                    if (newDates2[idx - 1].endDate < newDates[idx].endDate)
                        newDates2[idx - 1].endDate = newDates[idx].endDate;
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

    const handleDeleteChip = (entryToRemove: { startDate: Date, endDate: Date }) => {
        let newDates = props.dates.filter(item => (item.startDate != entryToRemove.startDate && item.startDate != entryToRemove.endDate));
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
                        let formattedDate = moment(item.startDate).format('YYYY-MM-DD');
                        if (item.endDate && moment(item.startDate).add(1, 'day').toDate() < item.endDate)
                            formattedDate += ' - ' + moment(item.endDate).format('YYYY-MM-DD');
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
                    <Box sx={{ p: 2 }}>
                        <LocalizationProvider dateAdapter={AdapterDateFns}>
                            <DatePicker openTo="year" views={['year', 'month', 'day']} label={i18next.t('MultipleDateRangePicker.from')}
                                value={startDate} onChange={(newValue) => setStartDate(newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params) => <TextField  {...params} helperText={null} size='small' sx={{ mr: 1 }} />}
                            />
                            <DatePicker disabled={startDate === null}
                                openTo="year" views={['year', 'month', 'day']} label={i18next.t('MultipleDateRangePicker.to')}
                                value={endDate} onChange={(newValue) => handleSetEndDate(newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params) => <TextField {...params} helperText={null} size='small' sx={{ mr: 1 }} />}
                            />
                        </LocalizationProvider>
                        <Button variant='contained' color='primary' onClick={handleAddDateRange}><Trans i18nKey='buttons.add' /></Button>
                    </Box>
                </Popover>
            </Grid>
        </Grid >
    </Paper>);
};

export default MultipleDateRangePicker;
