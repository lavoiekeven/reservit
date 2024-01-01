import { Grid, TextField, MenuItem, InputAdornment, IconButton, List, ListItem, ListItemText, Typography, Paper } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { useState } from 'react';
import moment from 'moment';
import { DatePicker } from '@mui/x-date-pickers';
import { Schedule } from '../../../types/ScheduleAvailability';
import { PricingModel } from '../../../types/PricingModel';

type Props = {
    pricingModelIds: string[],
    onChange: (newPricingModeldIds: string[]) => void
    pricingModels: PricingModel[]
};

const PricingModelPicker = (props: Props) => {

    const [selectedPricingModelId, setSelectedPricingModelId] = useState<string>('');

    const handleAddPricingModel = () => {
        let newPricingModeldIds = [...props.pricingModelIds];
        let found = newPricingModeldIds.includes(selectedPricingModelId);
        if (!found)
            newPricingModeldIds.push(selectedPricingModelId);

        props.onChange(newPricingModeldIds);
    }

    const handleRemovePrice = (pricingModelId: string) => {
        let newPrices = props.pricingModelIds.filter((item) => item !== pricingModelId);
        props.onChange(newPrices);
    }

    return <Grid item xs={12} >
        <Paper sx={{ pl: 1, px: 1, pb: 1, borderRadius: 1 }}>
            <Grid item xs={12} sx={{ mt: 0, mb: 1, p: 0, height: 10 }}>
                <Typography variant='caption' color='text.secondary'>{i18next.t('PricingModelPicker.title')}</Typography>
            </Grid>
            <List sx={{ minHeight: 200 }}>
                {
                    props.pricingModelIds.length ?
                        props.pricingModelIds.map((pricingModelId) => {
                            let pricingModel = props.pricingModels.find(item => item.id === pricingModelId);
                            return <ListItem secondaryAction={<IconButton edge="end" aria-label="delete" onClick={e => handleRemovePrice(pricingModelId)}><DeleteIcon /></IconButton>}
                                dense sx={{ border: 1, borderColor: 'grey.500', borderRadius: 1, mb: 1 }}>
                                <ListItemText primary={pricingModel ? pricingModel.name : i18next.t('PricingModelPicker.NameNotFound')} />
                            </ListItem>
                        })
                        :
                        <ListItem dense>
                            <ListItemText primary={i18next.t('PricingModelPicker.msgAddPricingModel')} sx={{ color: 'text.disabled' }} />
                        </ListItem>
                }
            </List>
            <Grid container xs={12} sx={{ borderTop: 1, pt: 1, borderColor: 'text.disabled' }}>
                <Grid item xs={11}>
                    <TextField name="resource_type_id" value={selectedPricingModelId}
                        onChange={e => setSelectedPricingModelId(e.target.value)} select fullWidth size='small'>
                        {props.pricingModels.map(item => { return <MenuItem value={item.id}>{item.name}</MenuItem> })}
                    </TextField>
                </Grid>
                <Grid item xs={1}>
                    <IconButton aria-label="addPrice" onClick={handleAddPricingModel} size='large'>
                        <AddIcon />
                    </IconButton>
                </Grid>
            </Grid>
        </Paper>
    </Grid>;
};

export default PricingModelPicker;
