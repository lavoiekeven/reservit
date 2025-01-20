import AddIcon from '@mui/icons-material/Add';
import { Box, Button, Chip, Grid2 as Grid, IconButton, MenuItem, Paper, Popover, TextField, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import i18next from 'i18next';
import moment from 'moment';
import React from 'react';
import { Trans } from 'react-i18next';
import { useNotify } from '../../../Notify/NotifyProvider';
import { Schedule } from '../../../../types/ScheduleAvailability';
import { CustomFee } from '../../../../types/PricingModel';
import { formatPrice } from '../../../../helpers/ResourceConverter';

type Props = {
    customFees: CustomFee[],
    onChange: (newCustomFee: CustomFee[]) => void
};

const CustomFeePicker = (props: Props) => {
    const notify = useNotify();

    const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);

    const [name, setName] = React.useState('');
    const [fixedOrRatio, setFixedOrRatio] = React.useState<'fixed' | 'ratio'>('fixed');
    const [priceValue, setPriceValue] = React.useState('');

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleAddFee = () => {
        if (!name || !priceValue) {
            notify.error(i18next.t('SellingModelEditor.fillAllFields'));
            return;
        }

        handleClose();

        let newCustomFees = props.customFees;

        let newCustomFee: CustomFee = { name, fixed_price: null, ratio_price: null };
        if (fixedOrRatio === 'fixed')
            newCustomFee.fixed_price = Math.round(parseFloat(priceValue) * 100);
        else
            newCustomFee.ratio_price = parseFloat(priceValue) / 100;
        newCustomFees.push(newCustomFee);

        props.onChange(newCustomFees);

        setName('');
        setFixedOrRatio('fixed');
        setPriceValue('');
    }

    const handleDeleteChip = (entryToRemove: CustomFee) => {
        let newDates = props.customFees.filter(item => (item.name != entryToRemove.name));
        props.onChange(newDates);
    }

    const open = Boolean(anchorEl);
    const id = open ? 'simple-popover' : undefined;
    return (<Paper sx={{ pl: 1, px: 1, pb: 1, borderRadius: 1, width: '100%' }}>
        < Grid container>

            <Grid size={{ xs: 12 }} sx={{ mt: 0, mb: 1, p: 0, height: 10 }}>
                <Typography variant='caption' color='text.secondary'>{i18next.t('SellingModelEditor.customFees')}</Typography>
            </Grid>
            <Grid size={{ xs: 12 }} sx={{ mt: 1, height: 100 }}>
                {
                    props.customFees.map(item => {


                        let label = item.name;

                        if (item.fixed_price)
                            label += ' - ' + formatPrice(item.fixed_price) + ' $';
                        else if (item.ratio_price)
                            label += ' - ' + (item.ratio_price * 100) + ' %';
                        return <Chip color='warning' label={label} sx={{ mr: 1, mb: 1 }} onDelete={(e) => handleDeleteChip(item)} />;
                    })
                }
            </Grid>

            <Grid size={{ xs: 11 }} />
            <Grid size={{ xs: 1 }}>
                <IconButton aria-label="addPrice" onClick={handleClick} size='large' >
                    <AddIcon />
                </IconButton>
                <Popover id={id} open={open} anchorEl={anchorEl} onClose={handleClose}
                    anchorOrigin={{ vertical: 'center', horizontal: 'center' }}
                    transformOrigin={{ vertical: 'center', horizontal: 'center' }}>
                    <Box sx={{ p: 2 }}>

                        <TextField id="name" label={i18next.t('SellingModelEditor.name')} size='small' value={name} onChange={e => setName(e.target.value)}
                            variant="outlined" sx={{}} />
                        <TextField id="unitPrice" label='' size='small' value={fixedOrRatio} onChange={e => setFixedOrRatio(e.target.value as any)}
                            variant="outlined" sx={{ pl: 1, width: 150 }} select>
                            <MenuItem value='fixed'>{i18next.t('SellingModelEditor.fixedPrice')}</MenuItem>
                            <MenuItem value='ratio'>{i18next.t('SellingModelEditor.ratioPrice')}</MenuItem>
                        </TextField>
                        <TextField id="ratioPrice" label={i18next.t('SellingModelEditor.value')} size='small' value={priceValue} onChange={e => setPriceValue(e.target.value)}
                            variant="outlined" sx={{ pl: 1, pr: 1, width: 150 }} type='number' />

                        <Button variant='contained' color='primary' onClick={handleAddFee}><Trans i18nKey='Buttons.add' /></Button>
                    </Box>
                </Popover>
            </Grid>
        </Grid >
    </Paper>);
};

export default CustomFeePicker;
