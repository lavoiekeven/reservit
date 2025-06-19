import { Box, Typography, Grid, Card, CardContent, TextField, Button, CircularProgress, CardHeader, MenuItem } from "@mui/material";
import React, { ChangeEvent, useEffect } from "react";
import { useState } from "react";
import request from '../../../helpers/myAxios';
import { useNotify } from "../../Notify/NotifyProvider";
import i18next from "i18next";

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
    const [loading, setLoading] = useState(false);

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


        request().post('/api/configuration', configurations)
            .then((res) => {
            }).catch((err) => {
                notify.error(err);
            }).finally(() => {
                setLoading(false);
            });
    };


    return (
        <>
            <Grid container spacing={2} padding={2}>
                <Grid item xs={12} md={12}>
                    <Card>
                        <CardHeader title="Reservation" />
                        <CardContent>
                            <TextField
                                fullWidth
                                select
                                label="Reservation Type"
                                value={config.reservation.reservationType}
                                onChange={(e) =>
                                    handleChange('reservation', 'reservationType', e.target.value)
                                }
                            >
                                {reservationTypes.map((type) => (
                                    <MenuItem key={type} value={type}>
                                        {type}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                key={'infoMessage'}
                                fullWidth
                                multiline
                                label={'infoMessage'}
                                value={config.reservation.infoMessage}
                                onChange={(e) => handleChange('reservation', 'infoMessage', e.target.value)}
                                margin="dense"
                            />
                        </CardContent>
                    </Card>
                </Grid>

                <Grid item xs={12} md={12}>
                    <Card>
                        <CardHeader title="Company" />
                        <CardContent>
                            {Object.entries(config.company)
                                .filter(([key]) => key !== 'logoImageUid')
                                .map(([key, value]) => (
                                    <TextField
                                        key={key}
                                        fullWidth
                                        label={key}
                                        value={value}
                                        onChange={(e) => handleChange('company', key, e.target.value)}
                                        margin="dense"
                                    />
                                ))}

                            <Typography variant="subtitle1" mt={2}>
                                Logo
                            </Typography>
                            <img
                                src={logoPreview ?? ('/api/images/' + config.company.logoImageUid)}
                                alt="Logo Preview"
                                style={{ maxWidth: '100%', maxHeight: 150, marginBottom: 8 }}
                            />
                            <Button variant="outlined" component="label" sx={{ mb: 2 }}>
                                Upload Logo
                                <input
                                    hidden
                                    accept="image/*"
                                    type="file"
                                    onChange={(e) => handleImageChange(e, 'logo')}
                                />
                            </Button>

                            <Typography variant="subtitle1" mt={2}>
                                Background Image
                            </Typography>
                            <img
                                src={backgroundImagePreview ?? ('/api/images/' + config.reservation.backgroundImageUid)}
                                alt="Background Preview"
                                style={{ maxWidth: '100%', maxHeight: 150, marginBottom: 8 }}
                            />
                            <Button variant="outlined" component="label">
                                Upload Background Image
                                <input
                                    hidden
                                    accept="image/*"
                                    type="file"
                                    onChange={(e) => handleImageChange(e, 'backgroundImage')}
                                />
                            </Button>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid item xs={12} md={12}>
                    <Card>
                        <CardHeader title="Email Templates" />
                        <CardContent>
                            {Object.entries(config.emailTemplates).map(([key, value]) => (
                                <TextField
                                    key={key}
                                    fullWidth
                                    multiline
                                    label={key}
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
                        <CardHeader title="Stripe" />
                        <CardContent>
                            {Object.entries(config.stripe).map(([key, value]) => (
                                <TextField
                                    key={key}
                                    fullWidth
                                    label={key}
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
                        <CardHeader title="Mailjet" />
                        <CardContent>
                            {Object.entries(config.mailjet).map(([key, value]) => (
                                <TextField
                                    key={key}
                                    fullWidth
                                    label={key}
                                    value={value}
                                    onChange={(e) => handleChange('mailjet', key, e.target.value)}
                                    margin="dense"
                                />
                            ))}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Save Button */}
                <Grid item xs={12}>
                    <Button
                        variant="contained"
                        color="primary"
                        onClick={handleSave}
                        disabled={loading}
                        startIcon={loading ? <CircularProgress size={20} /> : null}
                    >
                        Save Configuration
                    </Button>
                </Grid>
            </Grid>
        </>
    );

}

export default ConfigurationView;