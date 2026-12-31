// @ts-nocheck
        $(document).ready(function() {

            //-----------------------------------------
            // Role Change
            //-----------------------------------------
            $("#RoleId").change(function() {

                let roleId = $(this).val();

                $(".menu-check").prop("checked", false);

                if (roleId == "")
                    return;

                $.ajax({

                    url: "/UserMaster/GetRolePermissions",

                    type: "GET",

                    data: { roleId: roleId },

                    success: function(result) {

                        $.each(result, function(i, item) {

                            $("#menu_" + item.menuId).prop("checked", true);

                        });

                    },

                    error: function() {

                        GCMS.alert("Unable to load permissions.");

                    }

                });

            });


            //-----------------------------------------
            // Save
            //-----------------------------------------
            $("#btnSave").click(function() {

                var token = $('input[name="__RequestVerificationToken"]').val();

                let roleId = $("#RoleId").val();

                if (roleId == "") {

                    GCMS.alert("Please Select Role");

                    return;

                }

                let permissions = [];

                $(".menu-check").each(function() {

                    permissions.push({

                        MenuId: Number($(this).val()),

                        IsActvFlag: $(this).is(":checked") ? 1 : 0,

                        IsDelFlag: $(this).is(":checked") ? 0 : 1

                    });

                });

                $.ajax({

                    url: "/UserMaster/SaveRoleMenuMapping",

                    type: "POST",

                    headers: {
                        RequestVerificationToken: token
                    },

                    contentType: "application/json",

                    data: JSON.stringify({

                        RoleId: Number(roleId),

                        Permissions: permissions

                    }),

                    success: function(response) {

                        if (response.success) {

                            GCMS.alert(response.message);

                        }
                        else {

                            GCMS.alert(response.message);

                        }

                    },

                    error: function() {

                        GCMS.alert("Error while saving.");

                    }

                });

            });

            $(".parent-check").change(function() {

                $(this)
                    .closest(".card")
                    .find(".child-check,.subchild-check")
                    .prop("checked", $(this).is(":checked"));

            });

            $(".child-check").change(function() {

                $(this)
                    .closest(".ms-4")
                    .find(".subchild-check")
                    .prop("checked", $(this).is(":checked"));

            });


            //-----------------------------------------
            // Reset
            //-----------------------------------------
            $("#btnReset").click(function() {

                $("#RoleId").val("");

                $(".menu-check").prop("checked", false);

            });

        });

    