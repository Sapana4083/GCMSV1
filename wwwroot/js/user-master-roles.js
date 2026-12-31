// @ts-nocheck
        var roleModal =
            new bootstrap.Modal(
                document.getElementById("roleModal"));

        $(document).ready(function() {

            $("#tblRole").DataTable({
                dom: 'lBfrtip',
                buttons: [
                    {
                        extend: 'print',
                        title: 'Role Master'
                    },
                    {
                        extend: 'excelHtml5',
                        title: 'Role Master'
                    }]
            });


        });

        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblRole");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement("a");

            a.href = url;

            a.download = "RoleMaster.xls";

            a.click();

        });

        $("#btnAddRole").click(function() {

            $("#RoleId").val("");

            $("#RoleName").val("");

            $("#RoleType").val("");

            $("#OrderNo").val("");

            $("#IsActvFlag").prop("checked", true);

            roleModal.show();

        });

        $(document).on("click", ".edit", function() {

            var id = $(this).data("id");

            $.get("/UserMaster/GetRole",
                { id: id },
                function(data) {

                    $("#RoleId").val(data.roleId);

                    $("#RoleName").val(data.roleName);

                    $("#RoleType").val(data.roleType);

                    $("#OrderNo").val(data.orderNo);

                    $("#IsActvFlag").prop("checked",
                        data.isActvFlag == 1);

                    roleModal.show();

                });

        });

        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            // Clear previous errors
            $("#errRoleName").text("");
            $("#errRoleType").text("");
            $("#errOrderNo").text("");

            let isValid = true;

            if (!$("#RoleName").val().trim()) {
                $("#errRoleName").text("Role Name is required.");
                isValid = false;
            }

            if (!$("#RoleType").val().trim()) {
                $("#errRoleType").text("Role Type is required.");
                isValid = false;
            }

            if (!$("#OrderNo").val() || isNaN($("#OrderNo").val())) {
                $("#errOrderNo").text("Order No is required and must be a number.");
                isValid = false;
            } else if (parseInt($("#OrderNo").val()) <= 0) {
                $("#errOrderNo").text("Order No must be greater than 0.");
                isValid = false;
            }

            if (!isValid) return;
            var isActive = $("#IsActvFlag").is(":checked") ? 1 : 0;
            $.ajax({

                url: "/UserMaster/SaveRole",

                type: "POST",

                headers: {
                    RequestVerificationToken: token
                },

                data: {

                    RoleId: $("#RoleId").val(),

                    RoleName: $("#RoleName").val(),

                    RoleType: $("#RoleType").val(),

                    OrderNo: $("#OrderNo").val(),

                    IsActvFlag: isActive,

                    IsDelFlag: isActive === 1 ? 0 : 1

                },

                success: function(r) {

                    if (r.success) {

                        roleModal.hide();

                        location.reload();

                    }
                    else {

                        GCMS.alert(r.message);

                    }

                },

                error: function() {

                    GCMS.alert("Save Failed");

                }

            });

        });

    