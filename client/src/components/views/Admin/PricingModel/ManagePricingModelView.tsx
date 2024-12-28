import { Box, Button, Grid, Paper, TextField, useTheme } from '@mui/material';

import i18next from 'i18next';
import { useEffect, useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';
import { useNotify } from '../../../Notify/NotifyProvider';
import PricingModelEditorModal from './PricingModelEditorModal';

import { TypeComputedProps, TypeOnSelectionChangeArg } from '@inovua/reactdatagrid-community/types/TypeDataGridProps';
import moment from 'moment';
import React, { MutableRefObject, useCallback } from 'react';
import { PricingModel } from '../../../../types/PricingModel';
import { ResourceType } from '../../../../types/Resource';
import { useConfirm } from '../../../modals/ConfirmModal';

import { ColDef, RowDoubleClickedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react'; // React Data Grid Component
ModuleRegistry.registerModules([AllCommunityModule]);

var doit: any;

interface ManageResourceTypesViewProps {
}

function SellingModelView(props: ManageResourceTypesViewProps) {
    const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();

    const initialFilter: any = { name: '', objectType: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [pricingModelRows, setPricingModelRows] = useState<PricingModel[]>([]);
    const [selectedPricingModel, setSelectedPricingModel] = useState<PricingModel | null>(null);

    const [editPricingModel, setEditPricingModel] = useState<PricingModel | null>(null);
    const [openPricingModelEditor, setOpenPricingModelEditor] = useState(false);

    const [colDefs, setColDefs] = useState<ColDef<PricingModel, any>[]>([]);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/api/pricingmodel', { params: params }).then((res) => {
            setPricingModelRows(res.data);
        }).catch((err) => {
            setPricingModelRows([]);
        });
    }

    const forceRender = () => {
        setPricingModelRows([...pricingModelRows]);
    }

    const getActiveDates = (pricingModel: PricingModel | undefined) => {
        if (pricingModel) {
            return moment(pricingModel.start_date).format('YYYY-MM-DD') + ' ' + i18next.t('SellingModelView.to') + ' ' +
                moment(pricingModel.end_date).format('YYYY-MM-DD');
        }
        return "";
    }

    useEffect(() => {

        setColDefs([
            { headerName: i18next.t('SellingModelView.name'), valueGetter: p => p.data?.name },
            { headerName: i18next.t('SellingModelView.description'), valueGetter: p => p.data?.description, flex: 1 },
            { headerName: i18next.t('SellingModelView.activeDates'), valueGetter: p => getActiveDates(p.data), width: 210 },
            {
                headerName: i18next.t('SellingModelView.allowOnlineReservation'), valueGetter: p => p.data?.allow_online_reservation, cellRenderer: 'agCheckboxCellRenderer',
                cellEditor: 'agCheckboxCellEditor', maxWidth: 75
            }
        ]);

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    //Force redraw on browser size change
    window.onresize = function () {
        clearTimeout(doit);
        doit = setTimeout(() => { forceRender(); }, 100);
    };

    const handleReset = () => {
        setFilter(initialFilter);
        setPricingModelRows([]);
        setSelectedPricingModel(null);
    }

    const handleChange = (event: any) => {
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        setFilter({ ...filter, [field]: event.target.value });
    }

    const handleKeyPress = (e: any) => {
        if (e.key === 'Enter')
            handleSearch();
    }

    const handleAdd = () => {
        setEditPricingModel(null);
        setOpenPricingModelEditor(true);
    }

    const handleDelete = () => {
        if (selectedPricingModel) {
            confirm({
                description: i18next.t('SellingModelView.msgConfirmDelete'),
                confirmationText: i18next.t('buttons.yes'),
                cancellationText: i18next.t('buttons.no')
            }).then(() => {
                request().delete('/api/pricingmodel/' + selectedPricingModel.id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('SellingModelView.msgResourceDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('SellingModelView.msgNoResourceFound'));
                });
            })
        }
    }

    const handleEdit = () => {
        if (selectedPricingModel) {
            setEditPricingModel(selectedPricingModel);
            setOpenPricingModelEditor(true);
        }
    }

    const handleSelectionChange = useCallback((event: SelectionChangedEvent<PricingModel>) => {
        const pricingModels: PricingModel[] = event.api.getSelectedRows();
        setSelectedPricingModel(pricingModels.length ? pricingModels[0] : null);
    }, [])

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<PricingModel>) => {
        if (event.data) {
            setEditPricingModel(event.data);
            setOpenPricingModelEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("SellingModelView.title")} >
                <Button sx={{ ml: 2, mr: 2 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={4}>
                            <TextField id="name" fullWidth label={i18next.t('SellingModelView.name')} size='small'
                                value={filter.name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button variant='contained' onClick={handleSearch}><Trans i18nKey='buttons.search' /></Button>
                            <Button style={{ marginLeft: '8px' }} variant='outlined' onClick={handleReset}><Trans i18nKey='buttons.reset' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box>
            <Box className="ag-theme-quartz" sx={{ flexGrow: 1, px: 2, pb: 1 }}>
                <AgGridReact
                    rowData={pricingModelRows}
                    columnDefs={colDefs}
                    rowSelection={{
                        mode: 'singleRow',
                        checkboxes: false,
                        enableClickSelection: true,
                    }}
                    onSelectionChanged={handleSelectionChange}
                    onRowDoubleClicked={handleDoubleClicked}
                />
            </Box>
            <Box sx={{ display: 'flex', pb: 1, justifyContent: 'flex-end' }}>
                <Box style={{ flexGrow: 1 }} />
                <Button disabled={selectedPricingModel === null} sx={{ mr: 1 }} variant='contained' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button>
                <Button disabled={selectedPricingModel === null} sx={{ mr: 2 }} variant='contained' onClick={handleEdit}><Trans i18nKey='buttons.edit' /></Button>
            </Box>
            <PricingModelEditorModal open={openPricingModelEditor} editSellingModel={editPricingModel} onAbort={() => { setOpenPricingModelEditor(false); }} onSave={() => { setOpenPricingModelEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default SellingModelView

