import { Box, Typography, Grid, Card, CardContent, TextField, Button, CircularProgress, CardHeader, MenuItem, CardMedia, Stack, IconButton } from "@mui/material";
import React, { ChangeEvent, useEffect } from "react";
import { useState } from "react";
import request from '../../../helpers/myAxios';
import { useNotify } from "../../Notify/NotifyProvider";
import i18next from "i18next";
import Header from "../../Header";
import { Trans } from "react-i18next";
import DeleteIcon from '@mui/icons-material/Delete';

const reservationTypes = ['baseReservation', 'campingField'] as const;
type ReservationType = typeof reservationTypes[number];

interface Configurations {
    reservation:
    {
        reservationType: ReservationType,
        backgroundImageUid: string,
        infoMessage: string
    },
    company:
    {
        name: string,
        email: string,
        website: string,
        phone: string,
        logoImageUid: string
    },
    campsite:
    {
        mapImageUid: string,
        licenceNumber: string
    },
    emailTemplates: {
        reservationConfirmationTemplateHtml: string,
        reservationConfirmationSubjectText: string,
    },
    stripe:
    {
        privateKey: string,
        publicKey: string,
        webhookUrl: string,
    },
    mailjet:
    {
        apiKey: string,
        secret: string,
        emailSender: string,
        emailSenderName: string
    }
}

const UploadImageComponent = (imagePreview: string | null, imageUid: string, label: string, buttonLabel: string, onChange: (e: ChangeEvent<HTMLInputElement>) => void, onDelete: () => void) => {

    return <Box sx={{ mt: 1, border: 1, borderColor: 'divider', borderRadius: 2, p: 2, mb: 2, display: 'flex', flexDirection: 'column', alignItems: 'right' }}>
        <Typography variant="caption" gutterBottom>
            {label}
        </Typography>

        <Card
            variant="outlined"
            sx={{
                maxWidth: 300,
                maxHeight: 200,
                mb: 1,
                overflow: "hidden",
                borderRadius: 2,
                boxShadow: 1,
            }}
        >
            <CardMedia
                component="img"
                image={imagePreview ?? `/api/images/${imageUid}`}
                sx={{
                    objectFit: "contain",
                    width: "100%",
                    height: 150,
                    backgroundColor: "#f5f5f5",
                }}
            />
        </Card>

        <Stack direction="row" spacing={2}>
            <Button variant="outlined" component="label">
                {buttonLabel}
                <input
                    hidden
                    accept="image/*"
                    type="file"
                    onChange={(e) => onChange(e)}
                />
            </Button>
            <IconButton aria-label="delete" size="small" onClick={e => onDelete()}>
                <DeleteIcon fontSize="inherit" color="error" />
            </IconButton>
        </Stack>
    </Box>

}

interface ConfigurationViewProps {
}

const ConfigurationView = (props: ConfigurationViewProps) => {

    const notify = useNotify();

    const emptyConfigs = {
        reservation:
        {
            reservationType: 'baseReservation' as ReservationType, // Default value
            backgroundImageUid: '',
            infoMessage: ''
        },
        company:
        {
            name: '',
            email: '',
            website: '',
            phone: '',
            logoImageUid: ''
        },
        campsite:
        {
            mapImageUid: '',
            licenceNumber: ''
        },
        emailTemplates: {
            reservationConfirmationTemplateHtml: '',
            reservationConfirmationSubjectText: '',
        },
        stripe:
        {
            privateKey: '',
            publicKey: '',
            webhookUrl: '',
        },
        mailjet:
        {
            apiKey: '',
            secret: '',
            emailSender: '',
            emailSenderName: ''
        }
    };

    const [config, setConfig] = useState<Configurations>(emptyConfigs);

    const [logo, setLogo] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [backgroundImage, setBackgroundImage] = useState<File | null>(null);
    const [backgroundImagePreview, setBackgroundImagePreview] = useState<string | null>(null);
    const [campsiteMapImage, setCampsiteMapImage] = useState<File | null>(null);
    const [campsiteMapImagePreview, setCampsiteMapImagePreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    useEffect(() => {
        request().get('/api/configuration', {}).then((res) => {
            setConfig(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setConfig(emptyConfigs);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleChange = (section: string, key: string, value: string) => {
        setHasChanges(true);
        setConfig((prev) => ({
            ...prev,
            [section]: {
                ...prev[section as keyof typeof prev],
                [key]: value,
            },
        }));
    };

    const handleImageChange = (
        e: ChangeEvent<HTMLInputElement>,
        key: string
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setHasChanges(true);

        if (key === 'logo') {
            setLogo(file);
            const reader = new FileReader();
            reader.onload = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
        else if (key === 'backgroundImage') {
            setBackgroundImage(file);
            const reader = new FileReader();
            reader.onload = () => {
                setBackgroundImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
        else if (key === 'campsiteMapImage') {
            setCampsiteMapImage(file);
            const reader = new FileReader();
            reader.onload = () => {
                setCampsiteMapImagePreview(reader.result as string);
            }
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setLoading(true);

        const configurations = { ...config };

        if (backgroundImage) {
            const formData = new FormData();
            formData.append('file', backgroundImage);

            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    configurations.reservation.backgroundImageUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        if (logo) {
            const formData = new FormData();
            formData.append('file', logo);

            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    configurations.company.logoImageUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        if (campsiteMapImage) {
            const formData = new FormData();
            formData.append('file', campsiteMapImage);
            await request().post('/api/image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                }
            })
                .then((res) => {
                    if (!configurations.campsite)
                        configurations.campsite = { mapImageUid: res.data, licenceNumber: '' };
                    else
                        configurations.campsite.mapImageUid = res.data;
                }).catch((err) => {
                    notify.error(err);
                })
        }

        request().post('/api/configuration', configurations)
            .then((res) => {
            }).catch((err) => {
                notify.error(err);
            }).finally(() => {
                setLoading(false);
                setHasChanges(false);
            });
    };

    const handleImageDelete = (key: string) => {
        setHasChanges(true);

        if (key === 'logo') {
            setLogo(null);
            setLogoPreview(null);
            setConfig((prev) => ({
                ...prev,
                company: {
                    ...prev.company,
                    logoImageUid: '',
                }
            }));
        }
        else if (key === 'backgroundImage') {
            setBackgroundImage(null);
            setBackgroundImagePreview(null);
            setConfig((prev) => ({
                ...prev,
                reservation: {
                    ...prev.reservation,
                    backgroundImageUid: '',
                }
            }));
        }
        else if (key === 'campsiteMapImage') {
            setCampsiteMapImage(null);
            setCampsiteMapImagePreview(null);
            setConfig((prev) => ({
                ...prev,
                campsite: {
                    ...prev.campsite,
                    mapImageUid: '',
                }
            }));
        }
    }

    return (
        <>
            {/* Sticky Header */}
            <Box
                sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 10,
                    backgroundColor: 'background.paper',
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}
            >
                <Header title={i18next.t("ConfigurationView.title")} >
                    <Button disabled={!hasChanges} sx={{ ml: 1, mr: 1 }} variant='contained' color='primary' onClick={handleSave}><Trans i18nKey='Buttons.save' /></Button>
                </Header>
            </Box>

            {/* Scrollable content */}
            <Box
                sx={{
                    flex: 1,
                    overflowY: 'auto',
                    p: 2
                }}
            >
                <Grid container spacing={2} padding={2}>
                    <Grid item xs={12} md={12}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.reservation")} />
                            <CardContent>
                                <TextField
                                    fullWidth
                                    select
                                    label={i18next.t("ConfigurationView.reservationType")}
                                    value={config.reservation.reservationType}
                                    onChange={(e) =>
                                        handleChange('reservation', 'reservationType', e.target.value)
                                    }
                                >
                                    {reservationTypes.map((type) => (
                                        <MenuItem key={type} value={type}>
                                            {i18next.t(`ConfigurationView.reservationTypes.${type}`)}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                <TextField
                                    key={'infoMessage'}
                                    fullWidth
                                    multiline
                                    label={i18next.t("ConfigurationView.infoMessage")}
                                    value={config.reservation.infoMessage}
                                    onChange={(e) => handleChange('reservation', 'infoMessage', e.target.value)}
                                    margin="dense"
                                />

                                {config.reservation.reservationType === 'campingField' &&
                                    <TextField
                                        key={'licenceNumber'}
                                        fullWidth
                                        multiline
                                        label={i18next.t(`ConfigurationView.campsite.licenceNumber`)}
                                        value={config.campsite?.licenceNumber || ''}
                                        onChange={(e) => handleChange('campsite', 'licenceNumber', e.target.value)}
                                        margin="dense"
                                    />
                                }

                                {config.reservation.reservationType === 'campingField' &&
                                    UploadImageComponent(campsiteMapImagePreview, config.campsite?.mapImageUid || '',
                                        i18next.t("ConfigurationView.campsite.mapImage"), i18next.t("ConfigurationView.uploadCampsiteMapImage"),
                                        (e) => handleImageChange(e, 'campsiteMapImage'), () => handleImageDelete('campsiteMapImage'))


                                }
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={12}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.company")} />
                            <CardContent>

                                {Object.entries(config.company)
                                    .filter(([key]) => key !== 'logoImageUid')
                                    .map(([key, value]) => (
                                        <TextField
                                            key={key}
                                            fullWidth
                                            label={i18next.t(`ConfigurationView.companyFields.${key}`)}
                                            value={value}
                                            onChange={(e) => handleChange('company', key, e.target.value)}
                                            margin="dense"
                                        />
                                    ))}


                                {UploadImageComponent(logoPreview, config.company.logoImageUid,
                                    i18next.t("ConfigurationView.logo"), i18next.t("ConfigurationView.uploadLogo"),
                                    (e) => handleImageChange(e, 'logo'), () => handleImageDelete('logo'))}


                                {UploadImageComponent(backgroundImagePreview, config.reservation.backgroundImageUid,
                                    i18next.t("ConfigurationView.backgroundImage"), i18next.t("ConfigurationView.uploadBackgroundImage"),
                                    (e) => handleImageChange(e, 'backgroundImage'), () => handleImageDelete('backgroundImage'))}
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={12}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.emailTemplates")} />
                            <CardContent>
                                {Object.entries(config.emailTemplates).map(([key, value]) => (
                                    <TextField
                                        key={key}
                                        fullWidth
                                        multiline
                                        label={i18next.t(`ConfigurationView.emailTemplatesFields.${key}`)}
                                        value={value}
                                        onChange={(e) => handleChange('emailTemplates', key, e.target.value)}
                                        margin="dense"
                                    />
                                ))}
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={12}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.stripe")} />
                            <CardContent>
                                {Object.entries(config.stripe).map(([key, value]) => (
                                    <TextField
                                        key={key}
                                        fullWidth
                                        label={i18next.t(`ConfigurationView.stripeFields.${key}`)}
                                        value={value}
                                        onChange={(e) => handleChange('stripe', key, e.target.value)}
                                        margin="dense"
                                    />
                                ))}
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={12}>
                        <Card>
                            <CardHeader title={i18next.t("ConfigurationView.mailjet")} />
                            <CardContent>
                                {Object.entries(config.mailjet).map(([key, value]) => (
                                    <TextField
                                        key={key}
                                        fullWidth
                                        label={i18next.t(`ConfigurationView.mailjetFields.${key}`)}
                                        value={value}
                                        onChange={(e) => handleChange('mailjet', key, e.target.value)}
                                        margin="dense"
                                    />
                                ))}
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Box>
        </>
    );

}

export default ConfigurationView;