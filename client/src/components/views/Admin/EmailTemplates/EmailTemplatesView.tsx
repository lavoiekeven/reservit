import { Box, Button, Grid, Paper, TextField } from '@mui/material';

import i18next from 'i18next';
import { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';
import { useNotify } from '../../../Notify/NotifyProvider';

import React, { useCallback } from 'react';
import { useConfirm } from '../../../modals/ConfirmModal';

import { AllCommunityModule, ColDef, ModuleRegistry, RowDoubleClickedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react'; // React Data Grid Component
import { Policy } from '../../../../types/PricingModel';
import PolicyEditorModal from './EmailTemplatesModal';
ModuleRegistry.registerModules([AllCommunityModule]);


function EmailTemplatesView() {
    const notify = useNotify();
    const confirm = useConfirm();

    const initialFilter: any = { name: '', objectType: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [policies, setPolicies] = useState<Policy[]>([]);
    const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);

    const [editPolicy, setEditPolicy] = useState<Policy | null>(null);
    const [openPolicyEditor, setOpenPolicyEditor] = useState(false);

    const [colDefs, setColDefs] = useState<ColDef<Policy, any>[]>([]);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/api/emailtemplates', { params: params }).then((res) => {
            setPolicies(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setPolicies([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }




    useEffect(() => {
        setColDefs([
            { headerName: i18next.t('EmailTemplatesView.name'), valueGetter: p => p.data?.name },
            { headerName: i18next.t('EmailTemplatesView.description'), valueGetter: p => p.data?.description, flex: 1 },
        ]);

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleReset = () => {
        setFilter(initialFilter);
        setPolicies([]);
        setSelectedPolicy(null);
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
        setEditPolicy(null);
        setOpenPolicyEditor(true);
    }

    const handleDelete = () => {
        if (selectedPolicy) {
            confirm({
                description: i18next.t('PoliciesView.msgConfirmDelete'),
                confirmationText: i18next.t('Buttons.yes'),
                cancellationText: i18next.t('Buttons.no')
            }).then(() => {
                request().delete('/api/policy/' + selectedPolicy.id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('PoliciesView.msgResourceDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('PoliciesView.msgNoResourceFound'));
                });
            })
        }
    }

    const handleEdit = () => {
        if (selectedPolicy) {
            setEditPolicy(selectedPolicy);
            setOpenPolicyEditor(true);
        }
    }

    const handleSelectionChange = useCallback((event: SelectionChangedEvent<Policy>) => {
        const selRows: Policy[] = event.api.getSelectedRows();
        setSelectedPolicy(selRows.length ? selRows[0] : null);
    }, []);

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<Policy>) => {
        if (event.data) {
            setEditPolicy(event.data);
            setOpenPolicyEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("PoliciesView.title")} >
                <Button sx={{ mr: 2, ml: 2 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='Buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={4}>
                            <TextField id="name" fullWidth label={i18next.t('PoliciesView.name')} size='small'
                                value={filter.name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button variant='contained' onClick={handleSearch}><Trans i18nKey='Buttons.search' /></Button>
                            <Button style={{ marginLeft: '8px' }} variant='outlined' onClick={handleReset}><Trans i18nKey='Buttons.reset' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box>
            <Box className="ag-theme-quartz" sx={{ flexGrow: 1, px: 2, pb: 1 }}>
                <AgGridReact
                    rowData={policies}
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
                <Button disabled={selectedPolicy === null} sx={{ mr: 1 }} variant='contained' onClick={handleDelete}><Trans i18nKey='Buttons.delete' /></Button>
                <Button disabled={selectedPolicy === null} sx={{ mr: 2 }} variant='contained' onClick={handleEdit}><Trans i18nKey='Buttons.edit' /></Button>
            </Box>
            <PolicyEditorModal open={openPolicyEditor} editPolicy={editPolicy} onAbort={() => { setOpenPolicyEditor(false); }} onSave={() => { setOpenPolicyEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default EmailTemplatesView

