import { Box, Button, Grid, Paper, TextField } from '@mui/material';

import i18next from 'i18next';
import { useEffect, useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import { User } from '../../../../types/User';
import Header from '../../../Header';
import { useNotify } from '../../../Notify/NotifyProvider';
import UserEditorModal from './UserEditorModal';

import React, { useCallback } from 'react';
import { useConfirm } from '../../../modals/ConfirmModal';

import { ColDef, RowDoubleClickedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react'; // React Data Grid Component
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
ModuleRegistry.registerModules([AllCommunityModule]);

var doit: any;

interface ManageUserViewProps {
}

function ManageUserView(props: ManageUserViewProps) {
    //const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();
    const parentRef = useRef<HTMLDivElement>(null);

    const initialFilter: any = { first_name: '', last_name: '', email: '', username: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const [editUsers, setEditUser] = useState<User | null>(null);
    const [openUserEditor, setOpenUserEditor] = useState(false);

    const [colDefs, setColDefs] = useState<ColDef<User, any>[]>([]);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/api/user', { params: params }).then((res) => {
            setUsers(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setUsers([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }

    useEffect(() => {
        setColDefs([
            { headerName: i18next.t('ManageUserView.first_name'), valueGetter: p => p.data?.first_name },
            { headerName: i18next.t('ManageUserView.last_name'), valueGetter: p => p.data?.last_name },
            { headerName: i18next.t('ManageUserView.email'), valueGetter: p => p.data?.email, flex: 1 },
            { headerName: i18next.t('ManageUserView.username'), valueGetter: p => p.data?.username },
            {
                headerName: i18next.t('ManageUserView.status'), valueGetter: p => p.data?.id ? true : false, cellRenderer: 'agCheckboxCellRenderer',
                cellEditor: 'agCheckboxCellEditor', maxWidth: 75
            }
        ]);

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])


    const handleReset = () => {
        setFilter(initialFilter);
        setUsers([]);
    }

    const handleChange = (event: any) => {
        if (event.target.id === 'typeId')
            setFilter({ [event.target.id]: event.target.value });
        else
            setFilter({ ...filter, [event.target.id]: event.target.value });
    }

    const handleKeyPress = (e: any) => {
        if (e.key === 'Enter')
            handleSearch();
    }

    const handleAdd = () => {
        setEditUser(null);
        setOpenUserEditor(true);
    }

    const handleDelete = () => {
        if (selectedUser) {
            confirm({
                description: i18next.t('ManageUserView.msgConfirmDelete'),
                confirmationText: i18next.t('Buttons.yes'),
                cancellationText: i18next.t('Buttons.no')
            }).then(() => {
                request().delete('/api/user/' + selectedUser.id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('ManageUserView.msgUserDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('ManageUserView.msgNoUserFound'));
                });
            })
        }
    }

    const handleEdit = () => {
        if (selectedUser) {
            setEditUser(selectedUser);
            setOpenUserEditor(true);
        }
    }

    const handleSelectionChange = useCallback((event: SelectionChangedEvent<User>) => {
        const users: User[] = event.api.getSelectedRows();
        setSelectedUser(users.length ? users[0] : null);
    }, []);


    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<User>) => {
        if (event.data) {
            setEditUser(event.data);
            setOpenUserEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ManageUserView.title")} >
                <Button sx={{ ml: 2, mr: 2 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='Buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={4}>
                            <TextField id="first_name" fullWidth label={i18next.t('ManageUserView.first_name')} size='small'
                                value={filter.first_name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={4}>
                            <TextField id="last_name" fullWidth label={i18next.t('ManageUserView.last_name')} size='small'
                                value={filter.last_name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={4}>
                            <TextField id="username" fullWidth label={i18next.t('ManageUserView.username')} size='small'
                                value={filter.username} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={4}>
                            <TextField id="email" fullWidth label={i18next.t('ManageUserView.email')} size='small'
                                value={filter.email} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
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
                    rowData={users}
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
                <Button disabled={selectedUser ? false : true} sx={{ ml: '8px' }} variant='contained' onClick={handleDelete}><Trans i18nKey='Buttons.delete' /></Button>
                <Button disabled={selectedUser ? false : true} sx={{ ml: '8px' }} variant='contained' onClick={handleEdit}><Trans i18nKey='Buttons.edit' /></Button>
            </Box>
            <UserEditorModal open={openUserEditor} editUser={editUsers} onAbort={() => { setOpenUserEditor(false); }} onSave={() => { setOpenUserEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default ManageUserView

