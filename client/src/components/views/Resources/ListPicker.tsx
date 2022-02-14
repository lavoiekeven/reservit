import { Grid, TextField, MenuItem, InputAdornment, IconButton, List, ListItem, ListItemText, Typography, Paper } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { useState } from 'react';
import { idText } from 'typescript';

type Props = {
    itemKey: string,
    items: any[],
    selectedItemIds: string[],
    noItemLabel: string,
    label: string,
    onChange: (newSelectedItems: string[]) => void
    renderListItem: (item: any) => { primaryLabel: string, secondaryLabel: string },
    renderComboItem: (item: any) => string,
    minListHeight?: number
};

const ListPicker = (props: Props) => {

    const [comboValue, setComboValue] = useState<any>('');

    const handleRemoveItem = (item: any) => {
        props.onChange(props.selectedItemIds.filter(id => id !== item[props.itemKey]));
    }

    const handleAddItem = () => {
        if (comboValue) {
            const item = props.items.find(it => it[props.itemKey] === comboValue);
            const itemSelected = props.selectedItemIds.find(id => id === comboValue);
            if (item && !itemSelected)
                props.onChange([...props.selectedItemIds, item[props.itemKey]]);

            setComboValue('');
        }
    }

    return <Grid item spacing={1} xs={12}>
        <Paper sx={{ pl: 1, px: 1, pb: 1, borderRadius: 1 }}>
            <Grid item xs={12} sx={{ mt: 0, mb: 1, p: 0, height: 10 }}>
                <Typography variant='caption' color='text.secondary'>{props.label}</Typography>
            </Grid>
            <List sx={{ minHeight: props.minListHeight ? props.minListHeight : 200 }}>
                {
                    props.selectedItemIds.length ?
                        props.items.map((item) => {
                            if (props.selectedItemIds.includes(item[props.itemKey])) {
                                let itemData = props.renderListItem(item);
                                return <ListItem secondaryAction={<IconButton edge="end" aria-label="delete" onClick={e => handleRemoveItem(item)}><DeleteIcon /></IconButton>}
                                    dense sx={{ border: 1, borderColor: 'grey.500', borderRadius: 1, mb: 1 }}>
                                    <ListItemText primary={itemData.primaryLabel} secondary={itemData.secondaryLabel} />
                                </ListItem>
                            }
                        })
                        :
                        <ListItem dense>
                            <ListItemText primary={props.noItemLabel} sx={{ color: 'text.disabled' }} />
                        </ListItem>
                }
            </List>
            <Grid container xs={12} sx={{ borderTop: 1, pt: 1, borderColor: 'text.disabled' }}>
                <Grid item xs={11}>
                    <TextField name="comboItem" fullWidth size='small'
                        value={comboValue} onChange={e => setComboValue(e.target.value)} variant="outlined" select>
                        {props.items.map((item) => <MenuItem key={item[props.itemKey]} value={item[props.itemKey]}>{props.renderComboItem(item)}</MenuItem>)}
                    </TextField>
                </Grid>
                <Grid item xs={1}>
                    <IconButton aria-label="addItem" onClick={handleAddItem} size='large'>
                        <AddIcon />
                    </IconButton>
                </Grid>
            </Grid>
        </Paper>
    </Grid>;
};

export default ListPicker;
