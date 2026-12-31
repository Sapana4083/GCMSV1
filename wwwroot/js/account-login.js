// @ts-nocheck
const loginConfig = JSON.parse(document.getElementById("loginConfig").textContent);

        $(document).ready(function () {

            $("#togglePassword").click(function () {
                var pw = $("#password");
                var icon = $(this).find("i");
                if (pw.attr("type") === "password") {
                    pw.attr("type", "text");
                    icon.removeClass("bi-eye").addClass("bi-eye-slash");
                } else {
                    pw.attr("type", "password");
                    icon.removeClass("bi-eye-slash").addClass("bi-eye");
                }
            });

            $("#btnLogin").click(function () {

                var userName = $("#UserName").val();
                var password = $("#Password").val();

                if (userName === "" || password === "") {
                    return;
                }

                $("#loader").css("display", "flex");

                $.ajax({
                    url: loginConfig.loginUrl,
                    type: 'POST',

                    data: {
                        UserName: userName,
                        Password: password
                    },

                    success: function (response) {

                        $("#loader").hide();

                        if (response.success) {
                            window.location.href = response.redirectUrl;
                        } else {
                            showToast(response.message);
                        }
                    },

                    error: function () {
                        $("#loader").hide();
                        showToast("Something went wrong.");
                    }
                });
            });

        });
    